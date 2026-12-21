const { Notification, Enrollment } = require('../models');

async function createNotification({ recipient, title, message, type = 'system', link = '', metadata = {} }) {
  if (!recipient) return null;
  return Notification.create({
    recipient,
    title,
    message,
    type,
    link,
    metadata,
  });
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
  }

  return enrollments.map((e) => e.student).filter(Boolean);
}

module.exports = {
  createNotification,
  notifyCohortStudents,
};
