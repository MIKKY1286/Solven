/**
 * Scheduled job module for upcoming class reminders.
 * Can be invoked via Render Cron Jobs or a scheduler process.
 */
const { ClassSession } = require('../models');
const { notifyCohortStudents } = require('../services/notificationService');

async function sendUpcomingClassReminders() {
  const now = new Date();
  const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const sessions = await ClassSession.find({
    status: 'scheduled',
    scheduledDate: { $gte: now, $lte: in24Hours },
  })
    .populate('cohort', 'name')
    .lean();

  for (const s of sessions) {
    await notifyCohortStudents(s.cohort._id, {
      title: `Class Reminder: ${s.title}`,
      message: `Your live class for ${s.cohort.name} starts on ${new Date(s.scheduledDate).toDateString()} at ${s.startTime}.`,
      type: 'class',
      link: '/student/classes',
    });
  }

  return sessions.length;
}

module.exports = { sendUpcomingClassReminders };
