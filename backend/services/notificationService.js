const { Notification, Enrollment, Cohort, User } = require('../models');
const { ROLES } = require('../utils/constants');
const { sendPushToUsers } = require('./pushService');

function fireWebPush(userIds, payload) {
  sendPushToUsers(userIds, payload).catch((err) => {
    console.warn('[SOLVENN][WebPush] Background dispatch warning:', err.message);
  });
}

async function createNotification({ recipient, title, message, type = 'system', link = '', metadata = {} }) {
  if (!recipient) return null;
  const doc = await Notification.create({
    recipient,
    title,
    message,
    type,
    link,
    metadata,
  });

  fireWebPush([recipient], {
    title,
    body: message,
    url: link || '/',
    type,
  });

  return doc;
}

async function notifyCohortStudents(cohortId, { title, message, type = 'system', link = '', metadata = {} }) {
  const enrollments = await Enrollment.find({ cohort: cohortId, status: 'active' })
    .populate('student', '_id email fullName preferences')
    .lean();

  if (!enrollments.length) return [];

  const docs = enrollments
    .filter((e) => e.student?._id)
    .map((e) => ({
      recipient: e.student._id,
      title,
      message,
      type,
      link,
      metadata,
    }));

  if (docs.length) {
    await Notification.insertMany(docs, { ordered: false });
    fireWebPush(
      docs.map((d) => d.recipient),
      { title, body: message, url: link || '/student', type }
    );
  }

  return enrollments.map((e) => e.student).filter(Boolean);
}

/**
 * Notify all active Super Admins and permitted Administrators with role-appropriate portal links.
 * Pass `pathSuffix` like '/applications' or '/payments' so Super Admins get '/super-admin/applications'
 * and Administrators get '/admin/applications'.
 */
async function notifyAdmins({
  title,
  message,
  type = 'system',
  pathSuffix = '',
  permission = null,
  excludeUserId = null,
  metadata = {},
}) {
  const adminRoleFilter = permission
    ? {
        $or: [
          { role: ROLES.SUPER_ADMIN },
          { role: ROLES.ADMIN, permissions: permission },
        ],
      }
    : { role: { $in: [ROLES.SUPER_ADMIN, ROLES.ADMIN] } };

  const recipients = await User.find({
    status: 'active',
    ...adminRoleFilter,
  })
    .select('_id role')
    .lean();

  const filtered = recipients.filter(
    (u) => !excludeUserId || String(u._id) !== String(excludeUserId)
  );

  if (!filtered.length) return [];

  const cleanSuffix = pathSuffix ? (pathSuffix.startsWith('/') ? pathSuffix : `/${pathSuffix}`) : '';

  await Notification.insertMany(
    filtered.map((u) => ({
      recipient: u._id,
      title,
      message,
      type,
      link: `${u.role === ROLES.SUPER_ADMIN ? '/super-admin' : '/admin'}${cleanSuffix}`,
      metadata,
    })),
    { ordered: false }
  );

  const superAdminIds = filtered.filter((u) => u.role === ROLES.SUPER_ADMIN).map((u) => u._id);
  const adminIds = filtered.filter((u) => u.role === ROLES.ADMIN).map((u) => u._id);

  if (superAdminIds.length) {
    fireWebPush(superAdminIds, {
      title,
      body: message,
      url: `/super-admin${cleanSuffix}`,
      type,
    });
  }
  if (adminIds.length) {
    fireWebPush(adminIds, {
      title,
      body: message,
      url: `/admin${cleanSuffix}`,
      type,
    });
  }

  return filtered;
}

/**
 * Notify all instructors assigned to a cohort (excluding the actor if desired).
 */
async function notifyCohortInstructors(
  cohortId,
  { title, message, type = 'system', link = '/instructor/cohorts', excludeUserId = null, metadata = {} }
) {
  const cohort = await Cohort.findById(cohortId).select('instructors').lean();
  if (!cohort?.instructors?.length) return [];

  const recipientIds = cohort.instructors.filter(
    (id) => !excludeUserId || String(id) !== String(excludeUserId)
  );

  if (!recipientIds.length) return [];

  await Notification.insertMany(
    recipientIds.map((id) => ({
      recipient: id,
      title,
      message,
      type,
      link,
      metadata,
    })),
    { ordered: false }
  );

  fireWebPush(recipientIds, {
    title,
    body: message,
    url: link || '/instructor',
    type,
  });

  return recipientIds;
}

module.exports = {
  createNotification,
  notifyCohortStudents,
  notifyAdmins,
  notifyCohortInstructors,
};
