const { Resend } = require('resend');
const env = require('../config/env');
const { templates } = require('../templates/emailTemplates');

const resendClient = env.resendApiKey ? new Resend(env.resendApiKey) : null;

async function dispatchEmail({ to, subject, html }) {
  if (!to) return { sent: false, reason: 'missing_recipient' };
  if (!resendClient) {
    if (env.nodeEnv !== 'test') {
      console.log(
        `[SOLVENN][Email][Dry-Run] RESEND_API_KEY not set. Would send "${subject}" to ${
          Array.isArray(to) ? to.join(', ') : to
        }`
      );
    }
    return { sent: false, reason: 'resend_not_configured' };
  }

  try {
    const result = await resendClient.emails.send({
      from: env.emailFrom,
      to: Array.isArray(to) ? to : [to],
      subject,
      html,
    });
    if (result?.error) {
      console.error('[SOLVENN][Email] Resend API error:', result.error.message);
      return { sent: false, reason: result.error.message };
    }
    return { sent: true, id: result?.data?.id || null };
  } catch (err) {
    console.error('[SOLVENN][Email] Send error:', err.message);
    return { sent: false, reason: err.message };
  }
}

async function sendEmail({ to, subject, title, bodyHtml, ctaLabel, ctaUrl }) {
  const rendered = templates.genericNotice({ title: title || subject, bodyHtml, ctaLabel, ctaUrl });
  return dispatchEmail({ to, subject: subject || rendered.subject, html: rendered.html });
}

const emailTemplates = {
  registrationConfirmation: ({ to, ...params }) => {
    const rendered = templates.registrationConfirmation(params);
    return dispatchEmail({ to, ...rendered });
  },
  paymentConfirmation: ({ to, ...params }) => {
    const rendered = templates.paymentConfirmation(params);
    return dispatchEmail({ to, ...rendered });
  },
  applicationApproved: ({ to, ...params }) => {
    const rendered = templates.applicationApproved(params);
    return dispatchEmail({ to, ...rendered });
  },
  applicationRejected: ({ to, ...params }) => {
    const rendered = templates.applicationRejected(params);
    return dispatchEmail({ to, ...rendered });
  },
  classScheduled: ({ to, ...params }) => {
    const rendered = templates.classScheduled(params);
    return dispatchEmail({ to, ...rendered });
  },
  assignmentPublished: ({ to, ...params }) => {
    const rendered = templates.assignmentPublished(params);
    return dispatchEmail({ to, ...rendered });
  },
  assignmentGraded: ({ to, ...params }) => {
    const rendered = templates.assignmentGraded(params);
    return dispatchEmail({ to, ...rendered });
  },
  announcementPublished: ({ to, ...params }) => {
    const rendered = templates.announcementPublished(params);
    return dispatchEmail({ to, ...rendered });
  },
  certificateIssued: ({ to, ...params }) => {
    const rendered = templates.certificateIssued(params);
    return dispatchEmail({ to, ...rendered });
  },
};

module.exports = {
  sendEmail,
  dispatchEmail,
  emailTemplates,
  isResendConfigured: () => Boolean(resendClient),
};
