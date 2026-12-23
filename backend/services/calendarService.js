/**
 * Google Calendar API v3 & Automated Google Meet Conference Service
 *
 * - Supports real Google Calendar event creation with automatic Google Meet link
 *   provisioning via OAuth2 refresh token (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
 *   `GOOGLE_REFRESH_TOKEN`, optional `GOOGLE_CALENDAR_ID`).
 * - Falls back cleanly to manual Google Meet links when Google Calendar credentials
 *   are not configured or when an instructor supplies their own Meet URL.
 */
const crypto = require('crypto');
const axios = require('axios');
const env = require('../config/env');
const { AppError } = require('../utils/apiResponse');

const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_CALENDAR_BASE = 'https://www.googleapis.com/calendar/v3';

function isGoogleCalendarConfigured() {
  return Boolean(
    env.googleClientId &&
      env.googleClientSecret &&
      env.googleRefreshToken &&
      !env.googleClientId.includes('your_google')
  );
}

function isValidMeetUrl(url) {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(url.trim());
    return ['https:', 'http:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}

async function getGoogleAccessToken() {
  const res = await axios.post(
    GOOGLE_TOKEN_URL,
    new URLSearchParams({
      client_id: env.googleClientId,
      client_secret: env.googleClientSecret,
      refresh_token: env.googleRefreshToken,
      grant_type: 'refresh_token',
    }).toString(),
    {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      timeout: 12000,
    }
  );
  if (!res.data?.access_token) {
    throw new AppError('Failed to obtain Google OAuth2 access token.', 502);
  }
  return res.data.access_token;
}

function buildIsoRange(scheduledDate, startTime, durationMinutes = 90) {
  const baseDate = new Date(scheduledDate);
  const timeMatch = String(startTime || '').match(/(\d{1,2}):(\d{2})/);
  if (timeMatch) {
    let hours = parseInt(timeMatch[1], 10);
    const mins = parseInt(timeMatch[2], 10);
    if (/pm/i.test(startTime) && hours < 12) hours += 12;
    if (/am/i.test(startTime) && hours === 12) hours = 0;
    baseDate.setHours(hours, mins, 0, 0);
  }
  const endDate = new Date(baseDate.getTime() + Number(durationMinutes || 90) * 60 * 1000);
  return {
    startIso: baseDate.toISOString(),
    endIso: endDate.toISOString(),
  };
}

async function createGoogleCalendarMeetEvent({
  title,
  description = '',
  scheduledDate,
  startTime,
  durationMinutes = 90,
  attendeeEmails = [],
}) {
  if (!isGoogleCalendarConfigured()) {
    throw new AppError(
      'Google Calendar API is not configured. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REFRESH_TOKEN in backend/.env, or provide a manual Google Meet link.',
      503,
      'GOOGLE_CALENDAR_NOT_CONFIGURED'
    );
  }

  const accessToken = await getGoogleAccessToken();
  const { startIso, endIso } = buildIsoRange(scheduledDate, startTime, durationMinutes);
  const calendarId = encodeURIComponent(env.googleCalendarId || 'primary');

  const payload = {
    summary: `SOLVENN Live Class: ${title}`,
    description: description || 'Instructor-led live class session via SOLVENN Academy.',
    start: { dateTime: startIso },
    end: { dateTime: endIso },
    attendees: attendeeEmails.slice(0, 100).map((email) => ({ email })),
    conferenceData: {
      createRequest: {
        requestId: `solvenn-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`,
        conferenceSolutionKey: { type: 'hangoutsMeet' },
      },
    },
  };

  const res = await axios.post(
    `${GOOGLE_CALENDAR_BASE}/calendars/${calendarId}/events?conferenceDataVersion=1&sendUpdates=none`,
    payload,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      timeout: 15000,
    }
  );

  const event = res.data;
  const meetEntry = (event.conferenceData?.entryPoints || []).find(
    (ep) => ep.entryPointType === 'video'
  );
  const generatedMeetLink = event.hangoutLink || meetEntry?.uri || '';

  if (!generatedMeetLink) {
    throw new AppError('Google Calendar created the event but did not return a Meet link.', 502);
  }

  return {
    provider: 'google_calendar',
    meetLink: generatedMeetLink,
    calendarEventId: event.id || '',
  };
}

async function cancelGoogleCalendarEvent(calendarEventId) {
  if (!calendarEventId || !isGoogleCalendarConfigured()) return;
  try {
    const accessToken = await getGoogleAccessToken();
    const calendarId = encodeURIComponent(env.googleCalendarId || 'primary');
    await axios.delete(
      `${GOOGLE_CALENDAR_BASE}/calendars/${calendarId}/events/${encodeURIComponent(calendarEventId)}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        timeout: 10000,
      }
    );
  } catch (err) {
    console.warn('[SOLVENN][GoogleCalendar] Cancel warning:', err.message);
  }
}

async function scheduleSessionConference({
  title,
  description = '',
  scheduledDate,
  startTime,
  durationMinutes,
  manualMeetLink = '',
  autoGenerateMeet = false,
  attendeeEmails = [],
}) {
  if (autoGenerateMeet || (!manualMeetLink && isGoogleCalendarConfigured())) {
    return createGoogleCalendarMeetEvent({
      title,
      description,
      scheduledDate,
      startTime,
      durationMinutes,
      attendeeEmails,
    });
  }

  if (!isValidMeetUrl(manualMeetLink)) {
    throw new AppError('Please provide a valid Google Meet URL (https://meet.google.com/...).', 400);
  }

  return {
    provider: 'manual',
    meetLink: manualMeetLink.trim(),
    calendarEventId: '',
  };
}

module.exports = {
  isGoogleCalendarConfigured,
  isValidMeetUrl,
  scheduleSessionConference,
  cancelGoogleCalendarEvent,
};
