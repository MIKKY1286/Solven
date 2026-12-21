const { Enrollment, LearningModule, ClassSession, Assignment, Submission, Attendance, Announcement } = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');

exports.getMyEnrollments = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({
    student: req.user._id,
    status: { $in: ['active', 'completed'] },
  })
    .populate('programme')
    .populate({
      path: 'cohort',
      populate: { path: 'instructors', select: 'fullName email avatarUrl' },
    })
    .sort({ enrolledAt: -1 })
    .lean();

  const progIds = enrollments.map((e) => e.programme?._id).filter(Boolean);
  const modules = await LearningModule.find({ programme: { $in: progIds }, published: true })
    .sort({ order: 1 })
    .lean();

  const modulesByProg = {};
  for (const m of modules) {
    const k = String(m.programme);
    if (!modulesByProg[k]) modulesByProg[k] = [];
    modulesByProg[k].push(m);
  }

  const enriched = enrollments.map((e) => ({
    ...e,
    modules: modulesByProg[String(e.programme?._id)] || [],
  }));

  return sendSuccess(res, { data: enriched });
});

exports.getStudentOverview = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({
    student: req.user._id,
    status: { $in: ['active', 'completed'] },
  })
    .populate('programme', 'title slug durationLabel')
    .populate('cohort', 'name code startDate endDate scheduleSummary status')
    .sort({ enrolledAt: -1 })
    .lean();

  const cohortIds = enrollments.map((e) => e.cohort?._id).filter(Boolean);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const [upcomingClasses, assignments, submissions, announcements, attendanceRecords] = await Promise.all([
    ClassSession.find({
      cohort: { $in: cohortIds },
      status: { $in: ['scheduled', 'live'] },
      scheduledDate: { $gte: startOfToday },
    })
      .populate('cohort', 'name code')
      .populate('instructor', 'fullName')
      .sort({ scheduledDate: 1, startTime: 1 })
      .limit(5)
      .lean(),
    Assignment.find({ cohort: { $in: cohortIds }, published: true })
      .populate('cohort', 'name')
      .sort({ dueDate: 1 })
      .lean(),
    Submission.find({ student: req.user._id }).lean(),
    Announcement.find({
      $or: [{ scope: 'academy' }, { scope: 'cohort', cohort: { $in: cohortIds } }],
    })
      .populate('author', 'fullName role')
      .populate('cohort', 'name')
      .sort({ pinned: -1, createdAt: -1 })
      .limit(5)
      .lean(),
    Attendance.find({ student: req.user._id }).lean(),
  ]);

  const submissionMap = new Map(submissions.map((s) => [String(s.assignment), s]));
  const pendingAssignments = assignments
    .filter((a) => !submissionMap.has(String(a._id)))
    .slice(0, 5);

  const totalAtt = attendanceRecords.length;
  const presentAtt = attendanceRecords.filter((r) => ['present', 'late'].includes(r.status)).length;
  const attendancePercentage = totalAtt ? Math.round((presentAtt / totalAtt) * 100) : 0;

  return sendSuccess(res, {
    data: {
      enrollments,
      primaryEnrollment: enrollments[0] || null,
      nextClass: upcomingClasses[0] || null,
      upcomingClasses,
      pendingAssignments,
      pendingAssignmentsCount: assignments.filter((a) => !submissionMap.has(String(a._id))).length,
      completedSubmissionsCount: submissions.length,
      attendancePercentage,
      recentAnnouncements: announcements,
    },
  });
});

exports.toggleModuleProgress = asyncHandler(async (req, res) => {
  const { moduleId, lessonId } = req.body;
  const enrollment = await Enrollment.findOne({
    _id: req.params.id,
    student: req.user._id,
    status: { $in: ['active', 'completed'] },
  });
  if (!enrollment) throw new AppError('Enrollment not found.', 404);

  const allModules = await LearningModule.find({
    programme: enrollment.programme,
    published: true,
  }).lean();

  if (moduleId) {
    const exists = enrollment.completedModules.some((m) => String(m) === String(moduleId));
    if (exists) {
      enrollment.completedModules = enrollment.completedModules.filter(
        (m) => String(m) !== String(moduleId)
      );
    } else {
      enrollment.completedModules.push(moduleId);
    }
  }

  if (lessonId) {
    const key = String(lessonId);
    if (enrollment.completedLessons.includes(key)) {
      enrollment.completedLessons = enrollment.completedLessons.filter((l) => l !== key);
    } else {
      enrollment.completedLessons.push(key);
    }
  }

  const totalModules = allModules.length;
  enrollment.progressPercentage = totalModules
    ? Math.min(100, Math.round((enrollment.completedModules.length / totalModules) * 100))
    : 0;

  await enrollment.save();

  return sendSuccess(res, {
    message: 'Learning progress updated.',
    data: enrollment,
  });
});

exports.listAllEnrollments = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.cohortId) filter.cohort = req.query.cohortId;
  if (req.query.programmeId) filter.programme = req.query.programmeId;
  if (req.query.status) filter.status = req.query.status;

  const enrollments = await Enrollment.find(filter)
    .populate('student', 'fullName email phone avatarUrl status')
    .populate('programme', 'title slug')
    .populate('cohort', 'name code status')
    .sort({ enrolledAt: -1 })
    .lean();

  return sendSuccess(res, { data: enrollments });
});
