const { Cohort, Programme, Enrollment, User } = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const { ROLES } = require('../utils/constants');
const { logAudit } = require('../services/auditService');
const { createNotification } = require('../services/notificationService');

exports.listCohorts = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.programmeId) filter.programme = req.query.programmeId;
  if (req.query.status) filter.status = req.query.status;

  // Instructors only see cohorts assigned to them
  if (req.user.role === ROLES.INSTRUCTOR) {
    filter.instructors = req.user._id;
  }

  const cohorts = await Cohort.find(filter)
    .populate('programme', 'title slug fee currency durationLabel')
    .populate('instructors', 'fullName email avatarUrl')
    .sort({ startDate: -1 })
    .lean();

  const data = cohorts.map((c) => ({
    ...c,
    availableSlots: Math.max(0, c.capacity - (c.enrolledCount || 0)),
    effectiveFee: c.feeOverride != null ? c.feeOverride : c.programme?.fee || 0,
  }));

  return sendSuccess(res, { data });
});

exports.getCohort = asyncHandler(async (req, res) => {
  const cohort = await Cohort.findById(req.params.id)
    .populate('programme', 'title slug fee currency durationLabel')
    .populate('instructors', 'fullName email avatarUrl')
    .lean();

  if (!cohort) throw new AppError('Cohort not found.', 404);

  if (
    req.user.role === ROLES.INSTRUCTOR &&
    !cohort.instructors.some((i) => String(i._id) === String(req.user._id))
  ) {
    throw new AppError('You are not assigned to this cohort.', 403);
  }

  const enrollments = await Enrollment.find({ cohort: cohort._id })
    .populate('student', 'fullName email phone avatarUrl status')
    .sort({ enrolledAt: -1 })
    .lean();

  return sendSuccess(res, {
    data: {
      ...cohort,
      availableSlots: Math.max(0, cohort.capacity - (cohort.enrolledCount || 0)),
      students: enrollments,
    },
  });
});

exports.createCohort = asyncHandler(async (req, res) => {
  const {
    name,
    code,
    programme,
    startDate,
    endDate,
    registrationDeadline,
    capacity,
    feeOverride,
    depositOverride,
    scheduleSummary,
    instructors = [],
    status = 'upcoming',
  } = req.body;

  if (!name || !code || !programme || !startDate || !endDate || !registrationDeadline) {
    throw new AppError('Name, code, programme, dates, and registration deadline are required.', 400);
  }

  const progDoc = await Programme.findById(programme);
  if (!progDoc) throw new AppError('Selected programme not found.', 404);

  if (instructors.length) {
    const validInstructors = await User.countDocuments({
      _id: { $in: instructors },
      role: ROLES.INSTRUCTOR,
    });
    if (validInstructors !== instructors.length) {
      throw new AppError('One or more selected instructors are invalid.', 400);
    }
  }

  const cohort = await Cohort.create({
    name: name.trim(),
    code: code.trim().toUpperCase(),
    programme,
    startDate,
    endDate,
    registrationDeadline,
    capacity: Number(capacity) || 40,
    feeOverride: feeOverride !== undefined && feeOverride !== '' ? Number(feeOverride) : null,
    depositOverride: depositOverride !== undefined && depositOverride !== '' ? Number(depositOverride) : null,
    scheduleSummary: scheduleSummary || 'Tue & Thu • 7:00 PM WAT (Live via Google Meet)',
    instructors,
    status,
    createdBy: req.user._id,
  });

  await logAudit({
    req,
    action: 'cohort.create',
    resourceType: 'Cohort',
    resourceId: cohort._id,
    summary: `Created cohort ${cohort.name} (${cohort.code})`,
  });

  if (instructors.length) {
    await Promise.all(
      instructors.map((instId) =>
        createNotification({
          recipient: instId,
          title: `Assigned to Cohort: ${cohort.name}`,
          message: `You have been assigned to teach ${progDoc.title} — ${cohort.name} (${cohort.code}).`,
          type: 'system',
          link: '/instructor/cohorts',
        })
      )
    );
  }

  const populated = await Cohort.findById(cohort._id)
    .populate('programme', 'title slug fee currency')
    .populate('instructors', 'fullName email avatarUrl');

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Cohort created successfully.',
    data: populated,
  });
});

exports.updateCohort = asyncHandler(async (req, res) => {
  const cohort = await Cohort.findById(req.params.id);
  if (!cohort) throw new AppError('Cohort not found.', 404);

  const fields = [
    'name',
    'code',
    'programme',
    'startDate',
    'endDate',
    'registrationDeadline',
    'capacity',
    'feeOverride',
    'depositOverride',
    'scheduleSummary',
    'instructors',
    'status',
  ];

  const previousInstructors = (cohort.instructors || []).map((id) => String(id));

  for (const f of fields) {
    if (req.body[f] !== undefined) {
      cohort[f] = f === 'code' ? String(req.body[f]).toUpperCase() : req.body[f];
    }
  }
  await cohort.save();

  const newlyAssigned = (cohort.instructors || [])
    .map((id) => String(id))
    .filter((id) => !previousInstructors.includes(id));

  if (newlyAssigned.length) {
    await Promise.all(
      newlyAssigned.map((instId) =>
        createNotification({
          recipient: instId,
          title: `Assigned to Cohort: ${cohort.name}`,
          message: `You have been assigned as an instructor for ${cohort.name} (${cohort.code}).`,
          type: 'system',
          link: '/instructor/cohorts',
        })
      )
    );
  }

  await logAudit({
    req,
    action: 'cohort.update',
    resourceType: 'Cohort',
    resourceId: cohort._id,
    summary: `Updated cohort ${cohort.name}`,
    details: { status: cohort.status },
  });

  const populated = await Cohort.findById(cohort._id)
    .populate('programme', 'title slug fee currency')
    .populate('instructors', 'fullName email avatarUrl');

  return sendSuccess(res, { message: 'Cohort updated successfully.', data: populated });
});

exports.deleteCohort = asyncHandler(async (req, res) => {
  const cohort = await Cohort.findById(req.params.id);
  if (!cohort) throw new AppError('Cohort not found.', 404);

  const enrolled = await Enrollment.countDocuments({ cohort: cohort._id });
  if (enrolled > 0) {
    throw new AppError('Cannot delete a cohort with enrolled students. Archive it instead.', 400);
  }

  await cohort.deleteOne();
  return sendSuccess(res, { message: 'Cohort deleted successfully.' });
});
