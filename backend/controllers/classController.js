const { ClassSession, Cohort } = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const { ROLES } = require('../utils/constants');
const { assertInstructorCohortAccess } = require('../middleware/authMiddleware');
const {
  isValidMeetUrl,
  scheduleSessionConference,
  cancelGoogleCalendarEvent,
} = require('../services/calendarService');
const { notifyCohortStudents } = require('../services/notificationService');
const { emailTemplates } = require('../services/emailService');

exports.listClassSessions = asyncHandler(async (req, res) => {
  const { cohortId, status, timeframe } = req.query;
  const filter = {};

  if (req.user.role === ROLES.STUDENT) {
    filter.cohort = { $in: req.studentCohortIds || [] };
    if (cohortId) {
      if (!req.studentCohortIds.includes(String(cohortId))) {
        throw new AppError('You are not enrolled in this cohort.', 403);
      }
      filter.cohort = cohortId;
    }
  } else if (req.user.role === ROLES.INSTRUCTOR) {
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

  if (status) filter.status = status;

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (timeframe === 'upcoming') {
    filter.scheduledDate = { $gte: startOfToday };
    filter.status = { $in: ['scheduled', 'live'] };
  } else if (timeframe === 'past') {
    filter.$or = [{ scheduledDate: { $lt: startOfToday } }, { status: 'completed' }];
  }

  const sessions = await ClassSession.find(filter)
    .populate('cohort', 'name code')
    .populate('programme', 'title')
    .populate('instructor', 'fullName email avatarUrl')
    .populate('module', 'order title')
    .sort({ scheduledDate: timeframe === 'past' ? -1 : 1, startTime: 1 })
    .lean();

  return sendSuccess(res, { data: sessions });
});

exports.createClassSession = asyncHandler(async (req, res) => {
  const {
    title,
    description = '',
    cohortId,
    moduleId = null,
    scheduledDate,
    startTime,
    durationMinutes = 90,
    meetLink = '',
    autoGenerateMeet = false,
  } = req.body;

  if (!title || !cohortId || !scheduledDate || !startTime) {
    throw new AppError('Title, cohort, date, and start time are required.', 400);
  }
  if (!autoGenerateMeet && !meetLink) {
    throw new AppError('Please provide a Google Meet link or enable automatic Google Calendar Meet generation.', 400);
  }
  if (meetLink && !isValidMeetUrl(meetLink)) {
    throw new AppError('Please provide a valid Google Meet URL (https://meet.google.com/...).', 400);
  }

  await assertInstructorCohortAccess(req.user, cohortId);

  const cohort = await Cohort.findById(cohortId);
  if (!cohort) throw new AppError('Cohort not found.', 404);

  const conference = await scheduleSessionConference({
    title,
    description,
    scheduledDate,
    startTime,
    durationMinutes,
    manualMeetLink: meetLink,
    autoGenerateMeet: Boolean(autoGenerateMeet),
  });

  const session = await ClassSession.create({
    title: title.trim(),
    description: description.trim(),
    cohort: cohort._id,
    programme: cohort.programme,
    module: moduleId || null,
    instructor: req.user._id,
    scheduledDate: new Date(scheduledDate),
    startTime: startTime.trim(),
    durationMinutes: Number(durationMinutes) || 90,
    meetLink: conference.meetLink,
    calendarProvider: conference.provider,
    calendarEventId: conference.calendarEventId,
    status: 'scheduled',
  });

  const dateStr = new Date(scheduledDate).toDateString();
  const students = await notifyCohortStudents(cohort._id, {
    title: `New Live Class: ${session.title}`,
    message: `Scheduled for ${dateStr} at ${session.startTime} (${cohort.name}).`,
    type: 'class',
    link: '/student/classes',
  });

  const emails = students.filter((s) => s.preferences?.emailNotifications !== false).map((s) => s.email);
  if (emails.length) {
    await emailTemplates.classScheduled({
      to: emails,
      title: session.title,
      cohortName: cohort.name,
      dateStr,
      startTime: session.startTime,
      meetLink: session.meetLink,
    });
  }

  const populated = await ClassSession.findById(session._id)
    .populate('cohort', 'name code')
    .populate('instructor', 'fullName email');

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Class session scheduled successfully.',
    data: populated,
  });
});

exports.updateClassSession = asyncHandler(async (req, res) => {
  const session = await ClassSession.findById(req.params.id).populate('cohort', 'name');
  if (!session) throw new AppError('Class session not found.', 404);

  await assertInstructorCohortAccess(req.user, session.cohort._id);

  const fields = [
    'title',
    'description',
    'scheduledDate',
    'startTime',
    'durationMinutes',
    'meetLink',
    'recordingUrl',
    'status',
    'cancellationReason',
    'module',
  ];

  for (const f of fields) {
    if (req.body[f] !== undefined) {
      if (f === 'meetLink' && !isValidMeetUrl(req.body[f])) {
        throw new AppError('Please provide a valid Google Meet URL.', 400);
      }
      session[f] = f === 'scheduledDate' ? new Date(req.body[f]) : req.body[f];
    }
  }
  await session.save();

  if (session.status === 'cancelled' && session.calendarEventId) {
    await cancelGoogleCalendarEvent(session.calendarEventId);
  }

  const dateStr = new Date(session.scheduledDate).toDateString();
  const students = await notifyCohortStudents(session.cohort._id, {
    title:
      session.status === 'cancelled'
        ? `Class Cancelled: ${session.title}`
        : `Class Updated: ${session.title}`,
    message:
      session.status === 'cancelled'
        ? `The class "${session.title}" has been cancelled.${session.cancellationReason ? ` Reason: ${session.cancellationReason}` : ''}`
        : `Updated schedule: ${dateStr} at ${session.startTime}.`,
    type: 'class',
    link: '/student/classes',
  });

  const emails = students.filter((s) => s.preferences?.emailNotifications !== false).map((s) => s.email);
  if (emails.length) {
    await emailTemplates.classScheduled({
      to: emails,
      title: session.title,
      cohortName: session.cohort.name,
      dateStr,
      startTime: session.startTime,
      meetLink: session.meetLink,
      isUpdate: true,
    });
  }

  return sendSuccess(res, { message: 'Class session updated.', data: session });
});

exports.deleteClassSession = asyncHandler(async (req, res) => {
  const session = await ClassSession.findById(req.params.id);
  if (!session) throw new AppError('Class session not found.', 404);

  await assertInstructorCohortAccess(req.user, session.cohort);
  await session.deleteOne();

  return sendSuccess(res, { message: 'Class session deleted.' });
});
