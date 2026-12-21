const { Attendance, ClassSession, Enrollment, Cohort } = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const { ATTENDANCE_STATUSES, ROLES } = require('../utils/constants');
const { assertInstructorCohortAccess } = require('../middleware/authMiddleware');

/**
 * Bulk mark or update attendance for a class session.
 * Uses upsert on unique (classSession, student) to prevent duplicates while allowing corrections.
 */
exports.markSessionAttendance = asyncHandler(async (req, res) => {
  const { classSessionId, records } = req.body;
  if (!classSessionId || !Array.isArray(records) || !records.length) {
    throw new AppError('Class session ID and attendance records array are required.', 400);
  }

  const session = await ClassSession.findById(classSessionId);
  if (!session) throw new AppError('Class session not found.', 404);

  await assertInstructorCohortAccess(req.user, session.cohort);

  const validStatuses = Object.values(ATTENDANCE_STATUSES);
  const ops = [];

  for (const r of records) {
    if (!r.studentId || !validStatuses.includes(r.status)) {
      throw new AppError(`Invalid attendance record for student ${r.studentId}.`, 400);
    }
    ops.push({
      updateOne: {
        filter: { classSession: session._id, student: r.studentId },
        update: {
          $set: {
            cohort: session.cohort,
            markedBy: req.user._id,
            status: r.status,
            remarks: (r.remarks || '').trim(),
            markedAt: new Date(),
          },
        },
        upsert: true,
      },
    });
  }

  await Attendance.bulkWrite(ops, { ordered: false });

  const saved = await Attendance.find({ classSession: session._id })
    .populate('student', 'fullName email avatarUrl')
    .lean();

  return sendSuccess(res, {
    message: 'Attendance recorded successfully.',
    data: saved,
  });
});

exports.getSessionAttendance = asyncHandler(async (req, res) => {
  const session = await ClassSession.findById(req.params.sessionId)
    .populate('cohort', 'name code')
    .lean();
  if (!session) throw new AppError('Class session not found.', 404);

  await assertInstructorCohortAccess(req.user, session.cohort._id);

  const [enrollments, existingRecords] = await Promise.all([
    Enrollment.find({ cohort: session.cohort._id, status: { $in: ['active', 'completed'] } })
      .populate('student', 'fullName email avatarUrl')
      .lean(),
    Attendance.find({ classSession: session._id }).lean(),
  ]);

  const recordMap = new Map(existingRecords.map((r) => [String(r.student), r]));

  const roster = enrollments
    .filter((e) => e.student)
    .map((e) => {
      const rec = recordMap.get(String(e.student._id));
      return {
        student: e.student,
        status: rec?.status || '',
        remarks: rec?.remarks || '',
        markedAt: rec?.markedAt || null,
      };
    });

  return sendSuccess(res, { data: { session, roster } });
});

exports.getMyAttendance = asyncHandler(async (req, res) => {
  const records = await Attendance.find({ student: req.user._id })
    .populate('classSession', 'title scheduledDate startTime durationMinutes')
    .populate('cohort', 'name code')
    .sort({ markedAt: -1 })
    .lean();

  const total = records.length;
  const counts = { present: 0, absent: 0, late: 0, excused: 0 };
  for (const r of records) {
    if (counts[r.status] !== undefined) counts[r.status] += 1;
  }
  const attendancePercentage = total
    ? Math.round(((counts.present + counts.late) / total) * 100)
    : 0;

  return sendSuccess(res, {
    data: {
      summary: { total, ...counts, attendancePercentage },
      records,
    },
  });
});

exports.listAttendanceRecords = asyncHandler(async (req, res) => {
  const { cohortId, classSessionId, status } = req.query;
  const filter = {};

  if (req.user.role === ROLES.INSTRUCTOR) {
    const myCohorts = await Cohort.find({ instructors: req.user._id }).select('_id').lean();
    const myIds = myCohorts.map((c) => String(c._id));
    if (cohortId) {
      if (!myIds.includes(String(cohortId))) {
        throw new AppError('You are not assigned to this cohort.', 403);
      }
      filter.cohort = cohortId;
    } else {
      filter.cohort = { $in: myIds };
    }
  } else if (cohortId) {
    filter.cohort = cohortId;
  }

  if (classSessionId) filter.classSession = classSessionId;
  if (status) filter.status = status;

  const records = await Attendance.find(filter)
    .populate('student', 'fullName email')
    .populate('classSession', 'title scheduledDate startTime')
    .populate('cohort', 'name code')
    .populate('markedBy', 'fullName')
    .sort({ markedAt: -1 })
    .limit(200)
    .lean();

  return sendSuccess(res, { data: records });
});
