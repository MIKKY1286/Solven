/**
 * Google Calendar & Google Meet Integration Adapter
 *
 * Initial release: Instructors supply verified Google Meet links manually.
 * Future enhancement: Connect Google Workspace / OAuth2 Calendar API here to
 * automatically provision Google Calendar events with conferenceData (hangoutsMeet)
 * without changing controllers or database schemas.
 */

function isValidMeetUrl(url) {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(url.trim());
    return ['https:', 'http:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}

async function scheduleSessionConference({ title, scheduledDate, startTime, durationMinutes, manualMeetLink }) {
  // Future Google Calendar API hook:
  // If process.env.GOOGLE_CALENDAR_ENABLED === 'true', create calendar event and return generated meetLink & calendarEventId.
  return {
    provider: 'manual',
    meetLink: manualMeetLink.trim(),
    calendarEventId: '',
  };
}

module.exports = {
  isValidMeetUrl,
  scheduleSessionConference,
};
