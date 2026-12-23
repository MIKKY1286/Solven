const crypto = require('crypto');
const { Application, Cohort, Programme, Enrollment, Setting } = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const { APPLICATION_STATUSES, PAYMENT_TYPES } = require('../utils/constants');
const { emailTemplates } = require('../services/emailService');
const { createNotification, notifyAdmins } = require('../services/notificationService');
const { logAudit } = require('../services/auditService');

function generateReferenceCode() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `SOL-${year}-${suffix}`;
}

exports.createApplication = asyncHandler(async (req, res) => {
  const { fullName, phone, avatarUrl, programmeId, cohortId, paymentPlan = PAYMENT_TYPES.FULL, motivation = '' } = req.body;

  if (!programmeId || !cohortId || !fullName || !phone) {
    throw new AppError('Full name, phone, programme, and cohort are required.', 400);
  }

  const settings = await Setting.findOne({ key: 'platform' }).lean();
  if (settings && settings.registration?.registrationsOpen === false) {
    throw new AppError('Admissions registrations are currently closed.', 400);
  }

  const [programme, cohort] = await Promise.all([
    Programme.findById(programmeId),
    Cohort.findById(cohortId),
  ]);

  if (!programme || !programme.published) {
    throw new AppError('Selected programme is unavailable.', 404);
  }
  if (!cohort || String(cohort.programme) !== String(programme._id)) {
    throw new AppError('Selected cohort does not match the chosen programme.', 400);
  }
  if (!['upcoming', 'active'].includes(cohort.status)) {
    throw new AppError('This cohort is not open for applications.', 400);
  }
  if (cohort.enrolledCount >= cohort.capacity) {
    throw new AppError('This cohort has reached maximum capacity.', 400);
  }
  if (new Date(cohort.registrationDeadline) < new Date()) {
    throw new AppError('The registration deadline for this cohort has passed.', 400);
  }

  // Check multiple enrolments setting
  if (settings && settings.registration?.allowMultipleEnrollments === false) {
    const existingOther = await Application.findOne({
      applicantUser: req.user._id,
      status: { $ne: APPLICATION_STATUSES.REJECTED },
    });
    if (existingOther) {
      throw new AppError('You already have an active application on SOLVENN.', 409);
    }
  }

  const existingSameCohort = await Application.findOne({
    applicantUser: req.user._id,
    cohort: cohort._id,
  });
  if (existingSameCohort) {
    return sendSuccess(res, {
      message: 'Existing application retrieved.',
      data: existingSameCohort,
    });
  }

  const expectedFee = cohort.feeOverride != null ? cohort.feeOverride : programme.fee;

  // Sync phone / fullName / avatar onto user profile if provided
  req.user.fullName = fullName.trim();
  req.user.phone = phone.trim();
  if (avatarUrl) req.user.avatarUrl = avatarUrl;
  await req.user.save();

  const application = await Application.create({
    referenceCode: generateReferenceCode(),
    applicantUser: req.user._id,
    fullName: fullName.trim(),
    email: req.user.email,
    phone: phone.trim(),
    avatarUrl: avatarUrl || req.user.avatarUrl || '',
    programme: programme._id,
    cohort: cohort._id,
    paymentPlan,
    expectedFee,
    currency: programme.currency || 'NGN',
    status: APPLICATION_STATUSES.PENDING_PAYMENT,
    paymentStatus: 'unpaid',
    motivation,
  });

  await createNotification({
    recipient: req.user._id,
    title: 'Application Submitted',
    message: `Your application (${application.referenceCode}) for ${programme.title} has been created. Complete payment to enter admissions review.`,
    type: 'registration',
    link: '/student',
  });

  await notifyAdmins({
    title: 'New Student Application',
    message: `${application.fullName} applied for ${programme.title} (${cohort.name}) — Ref ${application.referenceCode}.`,
    type: 'registration',
    pathSuffix: '/applications',
    permission: 'manage_applications',
  });

  await emailTemplates.registrationConfirmation({
    to: req.user.email,
    fullName: application.fullName,
    referenceCode: application.referenceCode,
    programmeTitle: programme.title,
    cohortName: cohort.name,
  });

  const populated = await Application.findById(application._id)
    .populate('programme', 'title slug fee currency durationLabel paymentOptions')
    .populate('cohort', 'name code startDate endDate registrationDeadline capacity enrolledCount feeOverride depositOverride');

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Application submitted successfully. Proceed to payment.',
    data: populated,
  });
});

exports.getMyApplications = asyncHandler(async (req, res) => {
  const applications = await Application.find({ applicantUser: req.user._id })
    .populate('programme', 'title slug fee currency durationLabel paymentOptions')
    .populate('cohort', 'name code startDate endDate status')
    .populate('latestPayment', 'reference receiptNumber amount currency status paidAt')
    .sort({ createdAt: -1 })
    .lean();

  return sendSuccess(res, { data: applications });
});

exports.listApplications = asyncHandler(async (req, res) => {
  const { status, paymentStatus, programmeId, cohortId, search = '', page = 1, limit = 20 } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

  const query = {};
  if (status) query.status = status;
  if (paymentStatus) query.paymentStatus = paymentStatus;
  if (programmeId) query.programme = programmeId;
  if (cohortId) query.cohort = cohortId;
  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ fullName: regex }, { email: regex }, { referenceCode: regex }];
  }

  const [applications, total] = await Promise.all([
    Application.find(query)
      .populate('programme', 'title slug fee currency')
      .populate('cohort', 'name code startDate status capacity enrolledCount')
      .populate('latestPayment', 'reference receiptNumber amount status paidAt channel')
      .populate('reviewedBy', 'fullName email')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Application.countDocuments(query),
  ]);

  return sendSuccess(res, {
    data: applications,
    meta: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) },
  });
});

exports.addInternalNote = asyncHandler(async (req, res) => {
  const { note } = req.body;
  if (!note || !note.trim()) {
    throw new AppError('Note content is required.', 400);
  }

  const application = await Application.findById(req.params.id);
  if (!application) throw new AppError('Application not found.', 404);

  application.internalNotes.push({
    author: req.user._id,
    authorName: req.user.fullName,
    note: note.trim(),
  });
  await application.save();

  return sendSuccess(res, { message: 'Internal note added.', data: application });
});

exports.markUnderReview = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.id);
  if (!application) throw new AppError('Application not found.', 404);

  if (application.status === APPLICATION_STATUSES.APPROVED) {
    throw new AppError('Approved applications cannot be moved back to under review.', 400);
  }

  application.status = APPLICATION_STATUSES.UNDER_REVIEW;
  await application.save();

  return sendSuccess(res, { message: 'Application marked as Under Review.', data: application });
});

/**
 * Approves a student application (separate from payment confirmation!).
 * Creates the official Enrollment record and unlocks the student learning portal.
 */
exports.approveApplication = asyncHandler(async (req, res) => {
  const { note, allowUnpaidOverride = false } = req.body || {};

  const application = await Application.findById(req.params.id)
    .populate('programme', 'title')
    .populate('cohort', 'name capacity enrolledCount');

  if (!application) throw new AppError('Application not found.', 404);
  if (application.status === APPLICATION_STATUSES.APPROVED) {
    throw new AppError('This application has already been approved.', 409);
  }

  if (application.paymentStatus === 'unpaid' && !allowUnpaidOverride) {
    throw new AppError(
      'Payment has not been confirmed for this application. Confirm payment first or explicitly authorize an override.',
      400
    );
  }

  const cohort = await Cohort.findById(application.cohort._id);
  if (!cohort) throw new AppError('Associated cohort not found.', 404);
  if (cohort.enrolledCount >= cohort.capacity) {
    throw new AppError('Cohort is at full capacity. Increase cohort capacity before approving.', 400);
  }

  // Create Enrollment if not already existing
  let enrollment = await Enrollment.findOne({
    student: application.applicantUser,
    cohort: cohort._id,
  });

  if (!enrollment) {
    enrollment = await Enrollment.create({
      student: application.applicantUser,
      programme: application.programme._id,
      cohort: cohort._id,
      application: application._id,
      status: 'active',
      approvedBy: req.user._id,
      enrolledAt: new Date(),
    });
    cohort.enrolledCount += 1;
    await cohort.save();
  }

  application.status = APPLICATION_STATUSES.APPROVED;
  application.reviewedBy = req.user._id;
  application.reviewedAt = new Date();
  if (note && note.trim()) {
    application.internalNotes.push({
      author: req.user._id,
      authorName: req.user.fullName,
      note: `[Approved] ${note.trim()}`,
    });
  }
  await application.save();

  await createNotification({
    recipient: application.applicantUser,
    title: 'Admission Approved!',
    message: `Congratulations! Your admission into ${application.programme.title} (${cohort.name}) has been approved. Your learning dashboard is now unlocked.`,
    type: 'admission',
    link: '/student',
  });

  await emailTemplates.applicationApproved({
    to: application.email,
    fullName: application.fullName,
    programmeTitle: application.programme.title,
    cohortName: cohort.name,
  });

  await logAudit({
    req,
    action: 'application.approve',
    resourceType: 'Application',
    resourceId: application._id,
    summary: `Approved application ${application.referenceCode} for ${application.fullName}`,
    details: { enrollmentId: enrollment._id, cohortId: cohort._id },
  });

  return sendSuccess(res, {
    message: 'Application approved and student enrolled successfully.',
    data: { application, enrollment },
  });
});

exports.rejectApplication = asyncHandler(async (req, res) => {
  const { reason = '' } = req.body || {};

  const application = await Application.findById(req.params.id).populate('programme', 'title');
  if (!application) throw new AppError('Application not found.', 404);
  if (application.status === APPLICATION_STATUSES.APPROVED) {
    throw new AppError('Cannot reject an already approved application.', 400);
  }

  application.status = APPLICATION_STATUSES.REJECTED;
  application.rejectionReason = reason.trim();
  application.reviewedBy = req.user._id;
  application.reviewedAt = new Date();
  if (reason.trim()) {
    application.internalNotes.push({
      author: req.user._id,
      authorName: req.user.fullName,
      note: `[Rejected] ${reason.trim()}`,
    });
  }
  await application.save();

  await createNotification({
    recipient: application.applicantUser,
    title: 'Application Decision Update',
    message: `Your application (${application.referenceCode}) for ${application.programme.title} was not approved.${reason ? ` Note: ${reason}` : ''}`,
    type: 'admission',
    link: '/student',
  });

  await emailTemplates.applicationRejected({
    to: application.email,
    fullName: application.fullName,
    programmeTitle: application.programme.title,
    reason: reason.trim(),
  });

  await logAudit({
    req,
    action: 'application.reject',
    resourceType: 'Application',
    resourceId: application._id,
    summary: `Rejected application ${application.referenceCode}`,
    details: { reason },
  });

  return sendSuccess(res, {
    message: 'Application rejected.',
    data: application,
  });
});
