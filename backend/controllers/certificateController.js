const crypto = require('crypto');
const { Certificate, Enrollment, Attendance, Submission, Application, Setting } = require('../models');
const env = require('../config/env');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const { ROLES } = require('../utils/constants');
const { generateCertificatePdfStream } = require('../services/certificatePdfService');
const { createNotification } = require('../services/notificationService');
const { emailTemplates } = require('../services/emailService');
const { logAudit } = require('../services/auditService');

function generateCertificateId() {
  const year = new Date().getFullYear();
  return `SOL-CERT-${year}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

async function evaluateEligibility(enrollment) {
  const settings = await Setting.findOne({ key: 'platform' }).lean();
  const rules = settings?.certificateEligibility || {
    minAttendancePercentage: 70,
    minProgressPercentage: 80,
    minAverageGrade: 60,
    requireFullPayment: true,
  };

  const [attendanceRecords, gradedSubs, application] = await Promise.all([
    Attendance.find({ student: enrollment.student._id, cohort: enrollment.cohort._id }).lean(),
    Submission.find({
      student: enrollment.student._id,
      cohort: enrollment.cohort._id,
      status: 'graded',
    }).lean(),
    Application.findById(enrollment.application).lean(),
  ]);

  const totalAtt = attendanceRecords.length;
  const attended = attendanceRecords.filter((a) => ['present', 'late'].includes(a.status)).length;
  const attendanceRate = totalAtt ? Math.round((attended / totalAtt) * 100) : 100;

  const averageGrade = gradedSubs.length
    ? Math.round(
        gradedSubs.reduce((acc, s) => acc + ((s.grade || 0) / (s.maxScore || 100)) * 100, 0) /
          gradedSubs.length
      )
    : 100;

  const progressPercentage = enrollment.progressPercentage || 0;
  const paidInFull = !application || application.paymentStatus === 'paid';

  const reasons = [];
  if (attendanceRate < rules.minAttendancePercentage) {
    reasons.push(`Attendance ${attendanceRate}% is below required ${rules.minAttendancePercentage}%.`);
  }
  if (progressPercentage < rules.minProgressPercentage) {
    reasons.push(`Curriculum progress ${progressPercentage}% is below required ${rules.minProgressPercentage}%.`);
  }
  if (averageGrade < rules.minAverageGrade) {
    reasons.push(`Average grade ${averageGrade}% is below required ${rules.minAverageGrade}%.`);
  }
  if (rules.requireFullPayment && !paidInFull) {
    reasons.push('Tuition balance has not been paid in full.');
  }

  return {
    eligible: reasons.length === 0,
    reasons,
    metrics: { attendanceRate, progressPercentage, averageGrade, paidInFull },
    rules,
  };
}

exports.listCertificates = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === ROLES.STUDENT) {
    filter.student = req.user._id;
  } else {
    if (req.query.programmeId) filter.programme = req.query.programmeId;
    if (req.query.cohortId) filter.cohort = req.query.cohortId;
    if (req.query.status) filter.status = req.query.status;
  }

  const certificates = await Certificate.find(filter)
    .populate('student', 'fullName email')
    .populate('programme', 'title slug')
    .populate('cohort', 'name code')
    .populate('issuedBy', 'fullName')
    .sort({ createdAt: -1 })
    .lean();

  return sendSuccess(res, { data: certificates });
});

exports.getEligibleEnrollments = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({ status: { $in: ['active', 'completed'] } })
    .populate('student', 'fullName email')
    .populate('programme', 'title')
    .populate('cohort', 'name code status')
    .sort({ enrolledAt: -1 })
    .lean();

  const existingCerts = await Certificate.find().select('enrollment certificateId status').lean();
  const certMap = new Map(existingCerts.map((c) => [String(c.enrollment), c]));

  const results = [];
  for (const enr of enrollments) {
    if (!enr.student || !enr.programme || !enr.cohort) continue;
    const evaluation = await evaluateEligibility(enr);
    results.push({
      enrollmentId: enr._id,
      student: enr.student,
      programme: enr.programme,
      cohort: enr.cohort,
      certificate: certMap.get(String(enr._id)) || null,
      ...evaluation,
    });
  }

  return sendSuccess(res, { data: results });
});

exports.issueCertificate = asyncHandler(async (req, res) => {
  const { enrollmentId, completionDate, overrideEligibility = false } = req.body;
  if (!enrollmentId) throw new AppError('Enrollment ID is required.', 400);

  const enrollment = await Enrollment.findById(enrollmentId)
    .populate('student', 'fullName email preferences')
    .populate('programme', 'title')
    .populate('cohort', 'name');

  if (!enrollment) throw new AppError('Enrollment not found.', 404);

  const existing = await Certificate.findOne({ enrollment: enrollment._id });
  if (existing) {
    throw new AppError('A certificate has already been issued for this enrollment.', 409);
  }

  const evaluation = await evaluateEligibility(enrollment);
  if (!evaluation.eligible && !overrideEligibility) {
    throw new AppError(
      `Student does not meet certificate eligibility criteria: ${evaluation.reasons.join(' ')}`,
      400,
      'INELIGIBLE_FOR_CERTIFICATE'
    );
  }

  const certificateId = generateCertificateId();
  const verificationUrl = `${env.frontendUrl}/verify/${certificateId}`;

  const certificate = await Certificate.create({
    certificateId,
    student: enrollment.student._id,
    programme: enrollment.programme._id,
    cohort: enrollment.cohort._id,
    enrollment: enrollment._id,
    studentName: enrollment.student.fullName,
    programmeName: enrollment.programme.title,
    cohortName: enrollment.cohort.name,
    completionDate: completionDate ? new Date(completionDate) : new Date(),
    issuedBy: req.user._id,
    verificationUrl,
    status: 'active',
    metricsSnapshot: {
      attendanceRate: evaluation.metrics.attendanceRate,
      progressPercentage: evaluation.metrics.progressPercentage,
      averageGrade: evaluation.metrics.averageGrade,
    },
  });

  enrollment.status = 'completed';
  enrollment.completedAt = certificate.completionDate;
  await enrollment.save();

  await createNotification({
    recipient: enrollment.student._id,
    title: 'Certificate Issued!',
    message: `Your SOLVENN Certificate for ${enrollment.programme.title} (${certificateId}) is now available to download and verify.`,
    type: 'certificate',
    link: '/student/certificates',
  });

  await emailTemplates.certificateIssued({
    to: enrollment.student.email,
    fullName: enrollment.student.fullName,
    programmeName: enrollment.programme.title,
    certificateId,
    verificationUrl,
  });

  await logAudit({
    req,
    action: 'certificate.issue',
    resourceType: 'Certificate',
    resourceId: certificate._id,
    summary: `Issued certificate ${certificateId} to ${enrollment.student.fullName}`,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Certificate issued successfully.',
    data: certificate,
  });
});

exports.revokeCertificate = asyncHandler(async (req, res) => {
  const { reason = '' } = req.body || {};
  const certificate = await Certificate.findById(req.params.id);
  if (!certificate) throw new AppError('Certificate not found.', 404);

  certificate.status = 'revoked';
  certificate.revokedReason = reason.trim();
  await certificate.save();

  await logAudit({
    req,
    action: 'certificate.revoke',
    resourceType: 'Certificate',
    resourceId: certificate._id,
    summary: `Revoked certificate ${certificate.certificateId}`,
    details: { reason },
  });

  return sendSuccess(res, { message: 'Certificate revoked.', data: certificate });
});

/**
 * Public certificate verification endpoint (no auth required).
 */
exports.verifyCertificatePublic = asyncHandler(async (req, res) => {
  const certId = String(req.params.certificateId || '').trim().toUpperCase();
  const certificate = await Certificate.findOne({ certificateId: certId })
    .populate('programme', 'title durationLabel')
    .populate('cohort', 'name code')
    .lean();

  if (!certificate) {
    throw new AppError('No SOLVENN certificate matches this Certificate ID.', 404, 'CERTIFICATE_NOT_FOUND');
  }

  return sendSuccess(res, {
    data: {
      valid: certificate.status === 'active',
      status: certificate.status,
      certificateId: certificate.certificateId,
      studentName: certificate.studentName,
      programmeName: certificate.programmeName,
      cohortName: certificate.cohortName,
      completionDate: certificate.completionDate,
      verificationUrl: certificate.verificationUrl,
    },
  });
});

/**
 * Download official branded PDF certificate.
 * Accessible by certificate owner, admin/super_admin, or via valid certificateId on public verify page.
 */
exports.downloadCertificatePdf = asyncHandler(async (req, res) => {
  const certId = String(req.params.certificateId || '').trim().toUpperCase();
  const certificate = await Certificate.findOne({ certificateId: certId, status: 'active' }).lean();
  if (!certificate) {
    throw new AppError('Active certificate not found.', 404);
  }
  return generateCertificatePdfStream(certificate, res);
});
