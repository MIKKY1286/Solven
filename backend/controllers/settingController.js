const axios = require('axios');
const { Setting, AuditLog, ContactInquiry } = require('../models');
const env = require('../config/env');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const { logAudit } = require('../services/auditService');
const { isFirebaseConfigured } = require('../config/firebase');
const { isPaystackConfigured } = require('../services/paystackService');
const { isResendConfigured, emailTemplates } = require('../services/emailService');
const { isCloudinaryConfigured } = require('../services/cloudinaryService');
const { isGoogleCalendarConfigured } = require('../services/calendarService');
const { isWebPushConfigured } = require('../services/pushService');

async function ensureSettings() {
  let s = await Setting.findOne({ key: 'platform' });
  if (!s) s = await Setting.create({ key: 'platform' });
  return s;
}

exports.getSettings = asyncHandler(async (req, res) => {
  const settings = await ensureSettings();
  return sendSuccess(res, {
    data: settings,
    meta: {
      integrations: {
        firebase: isFirebaseConfigured() || Boolean(env.firebaseProjectId),
        paystack: isPaystackConfigured(),
        resend: isResendConfigured(),
        cloudinary: isCloudinaryConfigured(),
        googleCalendar: isGoogleCalendarConfigured(),
        webPush: isWebPushConfigured(),
      },
    },
  });
});

exports.updateSettings = asyncHandler(async (req, res) => {
  const settings = await ensureSettings();
  const sections = ['branding', 'registration', 'payment', 'email', 'certificateEligibility'];

  for (const sec of sections) {
    if (req.body[sec] && typeof req.body[sec] === 'object') {
      settings[sec] = { ...settings[sec].toObject(), ...req.body[sec] };
    }
  }
  await settings.save();

  await logAudit({
    req,
    action: 'settings.update',
    resourceType: 'Setting',
    resourceId: settings._id,
    summary: 'Updated platform configuration settings',
  });

  return sendSuccess(res, { message: 'Platform settings saved.', data: settings });
});

// Testimonials Management (no fabricated student testimonials)
exports.addTestimonial = asyncHandler(async (req, res) => {
  const { authorName, authorRole = '', programmeTitle = '', quote, avatarUrl = '', published = false } = req.body;
  if (!authorName || !quote) {
    throw new AppError('Author name and testimonial quote are required.', 400);
  }

  const settings = await ensureSettings();
  settings.testimonials.push({
    authorName: authorName.trim(),
    authorRole: authorRole.trim(),
    programmeTitle: programmeTitle.trim(),
    quote: quote.trim(),
    avatarUrl,
    published: Boolean(published),
  });
  await settings.save();

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Testimonial added.',
    data: settings.testimonials,
  });
});

exports.updateTestimonial = asyncHandler(async (req, res) => {
  const settings = await ensureSettings();
  const item = settings.testimonials.id(req.params.testimonialId);
  if (!item) throw new AppError('Testimonial not found.', 404);

  ['authorName', 'authorRole', 'programmeTitle', 'quote', 'avatarUrl', 'published'].forEach((k) => {
    if (req.body[k] !== undefined) item[k] = req.body[k];
  });
  await settings.save();
  return sendSuccess(res, { message: 'Testimonial updated.', data: settings.testimonials });
});

exports.deleteTestimonial = asyncHandler(async (req, res) => {
  const settings = await ensureSettings();
  const item = settings.testimonials.id(req.params.testimonialId);
  if (!item) throw new AppError('Testimonial not found.', 404);
  item.deleteOne();
  await settings.save();
  return sendSuccess(res, { message: 'Testimonial deleted.', data: settings.testimonials });
});

// FAQ Management
exports.addFaq = asyncHandler(async (req, res) => {
  const { question, answer, category = 'General', order = 0, published = true } = req.body;
  if (!question || !answer) throw new AppError('Question and answer are required.', 400);

  const settings = await ensureSettings();
  settings.faqs.push({ question: question.trim(), answer: answer.trim(), category, order, published });
  await settings.save();
  return sendSuccess(res, { statusCode: 201, message: 'FAQ added.', data: settings.faqs });
});

exports.deleteFaq = asyncHandler(async (req, res) => {
  const settings = await ensureSettings();
  const item = settings.faqs.id(req.params.faqId);
  if (!item) throw new AppError('FAQ not found.', 404);
  item.deleteOne();
  await settings.save();
  return sendSuccess(res, { message: 'FAQ deleted.', data: settings.faqs });
});

exports.listAuditLogs = asyncHandler(async (req, res) => {
  const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(100).lean();
  return sendSuccess(res, { data: logs });
});

exports.listInquiries = asyncHandler(async (req, res) => {
  const inquiries = await ContactInquiry.find().sort({ createdAt: -1 }).limit(100).lean();
  return sendSuccess(res, { data: inquiries });
});

exports.sendTestEmail = asyncHandler(async (req, res) => {
  const { to, template = 'approved' } = req.body;
  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    throw new AppError('Please provide a valid recipient email address.', 400);
  }
  if (!isResendConfigured()) {
    throw new AppError('RESEND_API_KEY is not configured in backend/.env.', 503);
  }

  let result;
  if (template === 'registration') {
    result = await emailTemplates.registrationConfirmation({
      to,
      fullName: req.user.fullName,
      referenceCode: 'SOL-2026-SAMPLE',
      programmeTitle: 'Frontend Development',
      cohortName: 'Frontend Cohort 01',
    });
  } else if (template === 'payment') {
    result = await emailTemplates.paymentConfirmation({
      to,
      fullName: req.user.fullName,
      reference: 'SOLPAY-SAMPLE-001',
      receiptNumber: 'RCPT-2026-SAMPLE',
      amount: 250000,
      currency: 'NGN',
      programmeTitle: 'Frontend Development',
    });
  } else if (template === 'class') {
    result = await emailTemplates.classScheduled({
      to,
      title: 'Live Architecture & React Workshop',
      cohortName: 'Frontend Cohort 01',
      dateStr: new Date(Date.now() + 86400000).toDateString(),
      startTime: '7:00 PM WAT',
      meetLink: 'https://meet.google.com/sol-ven-live',
    });
  } else if (template === 'graded') {
    result = await emailTemplates.assignmentGraded({
      to,
      fullName: req.user.fullName,
      title: 'Responsive Landing Page Architecture',
      grade: 94,
      maxScore: 100,
      feedback: 'Excellent component modularity, clean accessibility, and responsive breakpoints.',
    });
  } else if (template === 'certificate') {
    result = await emailTemplates.certificateIssued({
      to,
      fullName: req.user.fullName,
      programmeName: 'Frontend Development',
      certificateId: 'SOL-CERT-2026-SAMPLE',
      verificationUrl: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/verify/SOL-CERT-2026-SAMPLE`,
    });
  } else {
    result = await emailTemplates.applicationApproved({
      to,
      fullName: req.user.fullName,
      programmeTitle: 'Frontend Development',
      cohortName: 'Frontend Cohort 01',
    });
  }

  if (!result.sent) {
    throw new AppError(`Resend delivery failed: ${result.reason}`, 502);
  }

  return sendSuccess(res, {
    message: `Test email (${template}) sent to ${to} via Resend.`,
    data: result,
  });
});

exports.testPaystackConnection = asyncHandler(async (req, res) => {
  if (!isPaystackConfigured()) {
    throw new AppError('PAYSTACK_SECRET_KEY is not configured in backend/.env.', 503);
  }
  const response = await axios.get('https://api.paystack.co/transaction?perPage=1', {
    headers: { Authorization: `Bearer ${env.paystackSecretKey}` },
    timeout: 15000,
  });
  if (!response.data?.status) {
    throw new AppError('Paystack rejected the configured secret key.', 502);
  }
  const mode = env.paystackSecretKey.startsWith('sk_live_') ? 'LIVE' : 'TEST';
  return sendSuccess(res, {
    message: `Paystack API verified successfully (${mode} mode).`,
    data: { mode, connected: true },
  });
});
