const { Announcement, Cohort, User } = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const { ROLES } = require('../utils/constants');
const { assertInstructorCohortAccess } = require('../middleware/authMiddleware');
const { notifyCohortStudents, notifyCohortInstructors, notifyAdmins } = require('../services/notificationService');
const { sendPushToUsers } = require('../services/pushService');
const { Notification } = require('../models');
const { emailTemplates } = require('../services/emailService');

exports.listAnnouncements = asyncHandler(async (req, res) => {
  const { cohortId, scope } = req.query;
  let filter = {};

  if (req.user.role === ROLES.STUDENT) {
    filter = {
      $or: [
        { scope: 'academy' },
        { scope: 'cohort', cohort: { $in: req.studentCohortIds || [] } },
      ],
    };
  } else if (req.user.role === ROLES.INSTRUCTOR) {
    const myCohorts = await Cohort.find({ instructors: req.user._id }).select('_id').lean();
    const myIds = myCohorts.map((c) => c._id);
    filter = {
      $or: [{ scope: 'academy' }, { scope: 'cohort', cohort: { $in: myIds } }],
    };
    if (cohortId) {
      await assertInstructorCohortAccess(req.user, cohortId);
      filter = { scope: 'cohort', cohort: cohortId };
    }
  } else {
    if (scope) filter.scope = scope;
    if (cohortId) filter.cohort = cohortId;
  }

  const announcements = await Announcement.find(filter)
    .populate('author', 'fullName role avatarUrl')
    .populate('cohort', 'name code')
    .populate('programme', 'title')
    .sort({ pinned: -1, createdAt: -1 })
    .limit(60)
    .lean();

  return sendSuccess(res, { data: announcements });
});

exports.createAnnouncement = asyncHandler(async (req, res) => {
  const { title, body, scope = 'academy', cohortId = null, priority = 'normal', pinned = false } = req.body;
  if (!title || !body) {
    throw new AppError('Announcement title and message body are required.', 400);
  }

  let resolvedScope = scope;
  let cohort = null;

  if (req.user.role === ROLES.INSTRUCTOR) {
    resolvedScope = 'cohort';
    if (!cohortId) {
      throw new AppError('Instructors must select one of their assigned cohorts for an announcement.', 400);
    }
    await assertInstructorCohortAccess(req.user, cohortId);
  }

  if (resolvedScope === 'cohort') {
    if (!cohortId) throw new AppError('Cohort is required for cohort-scoped announcements.', 400);
    cohort = await Cohort.findById(cohortId);
    if (!cohort) throw new AppError('Cohort not found.', 404);
  }

  const announcement = await Announcement.create({
    title: title.trim(),
    body: body.trim(),
    scope: resolvedScope,
    cohort: cohort ? cohort._id : null,
    programme: cohort ? cohort.programme : null,
    author: req.user._id,
    priority,
    pinned: Boolean(pinned) && req.user.role !== ROLES.INSTRUCTOR,
  });

  if (resolvedScope === 'cohort' && cohort) {
    const students = await notifyCohortStudents(cohort._id, {
      title: `Cohort Announcement: ${announcement.title}`,
      message: announcement.body.slice(0, 180),
      type: 'announcement',
      link: '/student/announcements',
    });
    await notifyCohortInstructors(cohort._id, {
      title: `Cohort Announcement: ${announcement.title}`,
      message: announcement.body.slice(0, 180),
      type: 'announcement',
      link: '/instructor/announcements',
      excludeUserId: req.user._id,
    });
    const emails = students
      .filter((s) => s.preferences?.emailNotifications !== false)
      .map((s) => s.email);
    if (emails.length) {
      await emailTemplates.announcementPublished({
        to: emails,
        title: announcement.title,
        body: announcement.body,
        scopeLabel: cohort.name,
      });
    }
  } else {
    // Academy-wide notification for active students & instructors
    const recipients = await User.find({
      status: 'active',
      role: { $in: [ROLES.STUDENT, ROLES.INSTRUCTOR] },
    })
      .select('_id email role preferences')
      .lean();

    if (recipients.length) {
      await Notification.insertMany(
        recipients.map((u) => ({
          recipient: u._id,
          title: `SOLVENN Announcement: ${announcement.title}`,
          message: announcement.body.slice(0, 180),
          type: 'announcement',
          link: u.role === ROLES.INSTRUCTOR ? '/instructor/announcements' : '/student/announcements',
        })),
        { ordered: false }
      );
      const studentIds = recipients.filter((u) => u.role === ROLES.STUDENT).map((u) => u._id);
      const instructorIds = recipients.filter((u) => u.role === ROLES.INSTRUCTOR).map((u) => u._id);
      if (studentIds.length) {
        sendPushToUsers(studentIds, {
          title: `SOLVENN Announcement: ${announcement.title}`,
          body: announcement.body.slice(0, 180),
          url: '/student/announcements',
          type: 'announcement',
        }).catch(() => {});
      }
      if (instructorIds.length) {
        sendPushToUsers(instructorIds, {
          title: `SOLVENN Announcement: ${announcement.title}`,
          body: announcement.body.slice(0, 180),
          url: '/instructor/announcements',
          type: 'announcement',
        }).catch(() => {});
      }
      const emails = recipients
        .filter((u) => u.preferences?.emailNotifications !== false)
        .map((u) => u.email);
      if (emails.length) {
        await emailTemplates.announcementPublished({
          to: emails.slice(0, 50),
          title: announcement.title,
          body: announcement.body,
          scopeLabel: 'Academy-Wide',
        });
      }
    }

    await notifyAdmins({
      title: `SOLVENN Announcement: ${announcement.title}`,
      message: announcement.body.slice(0, 180),
      type: 'announcement',
      pathSuffix: '/announcements',
      excludeUserId: req.user._id,
    });
  }

  const populated = await Announcement.findById(announcement._id)
    .populate('author', 'fullName role')
    .populate('cohort', 'name code');

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Announcement published successfully.',
    data: populated,
  });
});

exports.deleteAnnouncement = asyncHandler(async (req, res) => {
  const announcement = await Announcement.findById(req.params.id);
  if (!announcement) throw new AppError('Announcement not found.', 404);

  if (req.user.role === ROLES.INSTRUCTOR) {
    if (String(announcement.author) !== String(req.user._id)) {
      throw new AppError('You can only delete announcements you published.', 403);
    }
  }

  await announcement.deleteOne();
  return sendSuccess(res, { message: 'Announcement deleted.' });
});
