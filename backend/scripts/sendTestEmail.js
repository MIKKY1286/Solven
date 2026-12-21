/**
 * Send a live SOLVENN branded test email via Resend.
 * Usage:
 *   node scripts/sendTestEmail.js your-email@example.com [templateName]
 * Template options:
 *   registration | payment | approved | class | assignment | graded | certificate
 */
require('dotenv').config();
const { emailTemplates } = require('../services/emailService');

async function run() {
  const to = process.argv[2];
  const tpl = process.argv[3] || 'approved';

  if (!to) {
    console.error('Usage: node scripts/sendTestEmail.js <recipient@email.com> [approved|registration|payment|class|assignment|graded|certificate]');
    process.exit(1);
  }

  let result;
  if (tpl === 'registration') {
    result = await emailTemplates.registrationConfirmation({
      to,
      fullName: 'Adaeze Okafor',
      referenceCode: 'SOL-2026-DEMO01',
      programmeTitle: 'Frontend Development',
      cohortName: 'Frontend Cohort 01',
    });
  } else if (tpl === 'payment') {
    result = await emailTemplates.paymentConfirmation({
      to,
      fullName: 'Adaeze Okafor',
      reference: 'SOLPAY-DEMO-98421',
      receiptNumber: 'RCPT-2026-DEMO01',
      amount: 250000,
      currency: 'NGN',
      programmeTitle: 'Frontend Development',
    });
  } else if (tpl === 'class') {
    result = await emailTemplates.classScheduled({
      to,
      title: 'Week 4: React State & API Architecture',
      cohortName: 'Frontend Cohort 01',
      dateStr: new Date(Date.now() + 86400000).toDateString(),
      startTime: '7:00 PM WAT',
      meetLink: 'https://meet.google.com/sol-ven-live',
    });
  } else if (tpl === 'certificate') {
    result = await emailTemplates.certificateIssued({
      to,
      fullName: 'Adaeze Okafor',
      programmeName: 'Frontend Development',
      certificateId: 'SOL-CERT-2026-DEMO01',
      verificationUrl: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/verify/SOL-CERT-2026-DEMO01`,
    });
  } else {
    result = await emailTemplates.applicationApproved({
      to,
      fullName: 'Adaeze Okafor',
      programmeTitle: 'Frontend Development',
      cohortName: 'Frontend Cohort 01',
    });
  }

  console.log('[SOLVENN][TestEmail] Result:', JSON.stringify(result, null, 2));
  process.exit(result.sent ? 0 : 1);
}

run();
