const env = require('../config/env');

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderSummaryRows(rows = []) {
  if (!rows.length) return '';
  const items = rows
    .filter((r) => r && r.value !== undefined && r.value !== null && r.value !== '')
    .map(
      (r) => `
      <tr>
        <td style="padding:8px 0;font-size:13px;color:#6B7299;border-bottom:1px solid #E1E5FA;">${escapeHtml(r.label)}</td>
        <td align="right" style="padding:8px 0;font-size:13px;font-weight:700;color:${r.accent ? '#2B44CC' : '#182046'};border-bottom:1px solid #E1E5FA;">${escapeHtml(r.value)}</td>
      </tr>`
    )
    .join('');

  return `
    <table width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;background:#F6F7FF;border:1px solid #E1E5FA;border-radius:12px;padding:12px 18px;">
      ${items}
    </table>`;
}

function renderBaseLayout({
  preheader = 'SOLVENN Technology Academy Notification',
  category = 'SOLVENN ACADEMY',
  title,
  greeting = '',
  introHtml = '',
  summaryRows = [],
  calloutHtml = '',
  ctaLabel = '',
  ctaUrl = '',
  secondaryNote = '',
}) {
  const ctaBlock =
    ctaLabel && ctaUrl
      ? `
      <table cellpadding="0" cellspacing="0" style="margin:28px 0 8px;">
        <tr>
          <td style="border-radius:12px;background:#F05A1F;">
            <a href="${ctaUrl}" target="_blank" style="display:inline-block;padding:14px 28px;font-family:Inter,Arial,sans-serif;font-size:14px;font-weight:700;color:#FFFFFF;text-decoration:none;border-radius:12px;">
              ${escapeHtml(ctaLabel)} &rarr;
            </a>
          </td>
        </tr>
      </table>`
      : '';

  const calloutBlock = calloutHtml
    ? `<div style="margin:18px 0;padding:14px 16px;background:#ECEFFF;border-left:4px solid #2B44CC;border-radius:8px;font-size:13px;line-height:1.6;color:#182046;">${calloutHtml}</div>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#ECEFFF;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#3B4266;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#ECEFFF;padding:36px 16px;">
      <tr>
        <td align="center">
          <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#FFFFFF;border:1px solid #DCE0FA;border-radius:20px;overflow:hidden;box-shadow:0 12px 32px rgba(24,36,106,0.08);">
            <!-- Royal Indigo Brand Header -->
            <tr>
              <td style="background:#18246A;padding:28px 34px;">
                <table width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td>
                      <div style="font-size:22px;font-weight:800;letter-spacing:0.1em;color:#FFFFFF;">SOLVENN</div>
                      <div style="margin-top:4px;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#F05A1F;">Learn. Build. Become.</div>
                    </td>
                    <td align="right" valign="middle">
                      <span style="display:inline-block;padding:6px 12px;border-radius:999px;background:rgba(255,255,255,0.12);color:#C7CEFC;font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;">
                        ${escapeHtml(category)}
                      </span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Main Content -->
            <tr>
              <td style="padding:34px;">
                <h1 style="margin:0 0 14px;font-size:22px;line-height:1.3;font-weight:800;color:#182046;">${escapeHtml(title)}</h1>
                ${greeting ? `<p style="margin:0 0 12px;font-size:15px;font-weight:600;color:#182046;">${escapeHtml(greeting)}</p>` : ''}
                <div style="font-size:15px;line-height:1.65;color:#3B4266;">${introHtml}</div>
                ${renderSummaryRows(summaryRows)}
                ${calloutBlock}
                ${ctaBlock}
                ${secondaryNote ? `<p style="margin:18px 0 0;font-size:12px;line-height:1.6;color:#6B7299;">${secondaryNote}</p>` : ''}
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="background:#F6F7FF;padding:22px 34px;border-top:1px solid #E1E5FA;">
                <table width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="font-size:12px;line-height:1.6;color:#6B7299;">
                      <strong style="color:#182046;">SOLVENN Technology Academy</strong><br/>
                      Live Online Engineering Cohorts &bull; Lagos, Nigeria<br/>
                      Need help? <a href="mailto:admissions@solvenn.academy" style="color:#2B44CC;text-decoration:none;font-weight:600;">admissions@solvenn.academy</a>
                    </td>
                    <td align="right" valign="bottom" style="font-size:11px;color:#6B7299;">
                      <a href="${env.frontendUrl}" style="color:#2B44CC;text-decoration:none;font-weight:600;">Open Portal</a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

const templates = {
  registrationConfirmation: ({ fullName, referenceCode, programmeTitle, cohortName }) => ({
    subject: `SOLVENN Application Received — Ref ${referenceCode}`,
    html: renderBaseLayout({
      preheader: `Application ${referenceCode} received for ${programmeTitle}.`,
      category: 'ADMISSIONS',
      title: 'Application Submitted Successfully',
      greeting: `Hello ${fullName},`,
      introHtml: `<p style="margin:0;">Thank you for applying to <strong>SOLVENN Technology Academy</strong>. Your application has been registered in our admissions system.</p>`,
      summaryRows: [
        { label: 'Application Reference', value: referenceCode, accent: true },
        { label: 'Programme Track', value: programmeTitle },
        { label: 'Selected Cohort', value: cohortName },
        { label: 'Current Status', value: 'Pending Payment' },
      ],
      calloutHtml:
        '<strong>Next Step:</strong> Complete your tuition payment via Paystack from your Admissions Status Portal to move your application into Admissions Board Review.',
      ctaLabel: 'Track Application Status',
      ctaUrl: `${env.frontendUrl}/student`,
    }),
  }),

  paymentConfirmation: ({ fullName, reference, receiptNumber, amount, currency, programmeTitle }) => ({
    subject: `SOLVENN Payment Confirmed — Receipt ${receiptNumber}`,
    html: renderBaseLayout({
      preheader: `Tuition payment of ${currency} ${Number(amount).toLocaleString()} verified.`,
      category: 'PAYMENT RECEIPT',
      title: 'Tuition Payment Verified',
      greeting: `Hello ${fullName},`,
      introHtml: `<p style="margin:0;">We have confirmed your tuition payment through Paystack. Keep this receipt for your records.</p>`,
      summaryRows: [
        { label: 'Receipt Number', value: receiptNumber, accent: true },
        { label: 'Transaction Reference', value: reference },
        { label: 'Programme', value: programmeTitle },
        { label: 'Amount Paid', value: `${currency} ${Number(amount).toLocaleString()}`, accent: true },
        { label: 'Application Status', value: 'Payment Confirmed (Awaiting Review)' },
      ],
      calloutHtml:
        'Payment confirmation and admission approval are reviewed separately to uphold cohort quality. You will receive another email once your seat is formally approved.',
      ctaLabel: 'View Admissions Status',
      ctaUrl: `${env.frontendUrl}/student`,
    }),
  }),

  applicationApproved: ({ fullName, programmeTitle, cohortName }) => ({
    subject: `Welcome to SOLVENN — Admission Approved for ${programmeTitle}`,
    html: renderBaseLayout({
      preheader: `Congratulations ${fullName}! Your admission into ${programmeTitle} is approved.`,
      category: 'ADMISSION APPROVED',
      title: 'Congratulations — You Are Admitted!',
      greeting: `Welcome to SOLVENN, ${fullName}!`,
      introHtml: `<p style="margin:0;">We are thrilled to inform you that your admission into <strong>${escapeHtml(programmeTitle)}</strong> has been formally approved by the SOLVENN Admissions Board.</p>`,
      summaryRows: [
        { label: 'Programme Track', value: programmeTitle, accent: true },
        { label: 'Cohort', value: cohortName },
        { label: 'Portal Access', value: 'Unlocked & Active', accent: true },
      ],
      calloutHtml:
        'Sign in to your Student Portal to inspect your 12-module curriculum, view upcoming live Google Meet sessions, download course materials, and connect with your cohort.',
      ctaLabel: 'Open Student Portal',
      ctaUrl: `${env.frontendUrl}/student`,
    }),
  }),

  applicationRejected: ({ fullName, programmeTitle, reason }) => ({
    subject: `SOLVENN Application Update — ${programmeTitle}`,
    html: renderBaseLayout({
      preheader: `Update regarding your application for ${programmeTitle}.`,
      category: 'ADMISSIONS UPDATE',
      title: 'Application Decision Update',
      greeting: `Hello ${fullName},`,
      introHtml: `<p style="margin:0;">Thank you for your interest in <strong>${escapeHtml(programmeTitle)}</strong> at SOLVENN. After careful review, we are unable to approve your admission for this intake at this time.</p>`,
      calloutHtml: reason
        ? `<strong>Admissions Note:</strong> ${escapeHtml(reason)}`
        : 'If you have questions regarding your application or payment, please reach out to our admissions team.',
      ctaLabel: 'Contact Admissions',
      ctaUrl: `${env.frontendUrl}/contact`,
    }),
  }),

  classScheduled: ({ title, cohortName, dateStr, startTime, meetLink, isUpdate = false }) => ({
    subject: `${isUpdate ? 'Updated' : 'New'} Live Class: ${title} (${cohortName})`,
    html: renderBaseLayout({
      preheader: `Live Google Meet class "${title}" on ${dateStr} at ${startTime}.`,
      category: 'LIVE CLASS',
      title: isUpdate ? 'Live Class Schedule Updated' : 'New Live Class Scheduled',
      introHtml: `<p style="margin:0;">Your instructor has ${isUpdate ? 'updated' : 'scheduled'} a live interactive class session via Google Meet.</p>`,
      summaryRows: [
        { label: 'Class Topic', value: title, accent: true },
        { label: 'Cohort', value: cohortName },
        { label: 'Date', value: dateStr },
        { label: 'Start Time', value: startTime },
      ],
      ctaLabel: 'Join Google Meet Session',
      ctaUrl: meetLink || `${env.frontendUrl}/student/classes`,
      secondaryNote: 'Please join 5 minutes early with your code editor ready.',
    }),
  }),

  assignmentPublished: ({ title, cohortName, dueDateStr }) => ({
    subject: `New Assignment Published: ${title}`,
    html: renderBaseLayout({
      preheader: `New coursework "${title}" due ${dueDateStr}.`,
      category: 'ASSIGNMENT',
      title: 'New Practical Assignment Published',
      introHtml: `<p style="margin:0;">A new assignment has been published for your cohort. Review the full brief and upload your repository link or project files before the deadline.</p>`,
      summaryRows: [
        { label: 'Assignment', value: title, accent: true },
        { label: 'Cohort', value: cohortName },
        { label: 'Submission Deadline', value: dueDateStr },
      ],
      ctaLabel: 'View Assignment Brief',
      ctaUrl: `${env.frontendUrl}/student/assignments`,
    }),
  }),

  assignmentGraded: ({ fullName, title, grade, maxScore, feedback }) => ({
    subject: `Assignment Graded: ${title}`,
    html: renderBaseLayout({
      preheader: `Your submission for "${title}" scored ${grade}/${maxScore}.`,
      category: 'GRADE PUBLISHED',
      title: 'Your Submission Has Been Graded',
      greeting: `Hello ${fullName},`,
      introHtml: `<p style="margin:0;">Your instructor has reviewed and graded your practical assignment submission.</p>`,
      summaryRows: [
        { label: 'Assignment', value: title },
        { label: 'Score Awarded', value: `${grade} / ${maxScore}`, accent: true },
      ],
      calloutHtml: feedback
        ? `<strong>Instructor Feedback:</strong><br/>${escapeHtml(feedback)}`
        : '',
      ctaLabel: 'Review Grade & Feedback',
      ctaUrl: `${env.frontendUrl}/student/assignments`,
    }),
  }),

  announcementPublished: ({ title, body, scopeLabel }) => ({
    subject: `SOLVENN Announcement: ${title}`,
    html: renderBaseLayout({
      preheader: `${scopeLabel}: ${title}`,
      category: `${scopeLabel} NOTICE`,
      title,
      introHtml: `<p style="margin:0;">${escapeHtml(body).replace(/\n/g, '<br/>')}</p>`,
      ctaLabel: 'View in SOLVENN Portal',
      ctaUrl: `${env.frontendUrl}/student/announcements`,
    }),
  }),

  certificateIssued: ({ fullName, programmeName, certificateId, verificationUrl }) => ({
    subject: `Your SOLVENN Certificate is Ready — ${programmeName}`,
    html: renderBaseLayout({
      preheader: `Congratulations ${fullName}! Certificate ${certificateId} has been issued.`,
      category: 'GRADUATION CREDENTIAL',
      title: 'Official Certificate of Completion Issued',
      greeting: `Congratulations, ${fullName}!`,
      introHtml: `<p style="margin:0;">You have satisfied all academic, attendance, and project requirements for <strong>${escapeHtml(programmeName)}</strong> and been awarded an official verifiable SOLVENN credential.</p>`,
      summaryRows: [
        { label: 'Graduate', value: fullName },
        { label: 'Programme Completed', value: programmeName, accent: true },
        { label: 'Certificate ID', value: certificateId, accent: true },
      ],
      ctaLabel: 'Verify & Download PDF Certificate',
      ctaUrl: verificationUrl,
    }),
  }),

  genericNotice: ({ title, bodyHtml, ctaLabel, ctaUrl }) => ({
    subject: title,
    html: renderBaseLayout({
      category: 'SOLVENN',
      title,
      introHtml: bodyHtml,
      ctaLabel,
      ctaUrl,
    }),
  }),
};

module.exports = { renderBaseLayout, templates };
