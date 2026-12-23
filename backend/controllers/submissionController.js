const { Assignment, Submission, Cohort } = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const { ASSIGNMENT_STATUSES, ROLES } = require('../utils/constants');
const { assertInstructorCohortAccess } = require('../middleware/authMiddleware');
const { uploadBufferToCloudinary } = require('../services/cloudinaryService');
const { createNotification, notifyCohortInstructors } = require('../services/notificationService');
const { emailTemplates } = require('../services/emailService');

exports.submitAssignment = asyncHandler(async (req, res) => {
  const { assignmentId, externalLink = '', studentNotes = '' } = req.body;
  if (!assignmentId) throw new AppError('Assignment ID is required.', 400);

  const assignment = await Assignment.findById(assignmentId);
  if (!assignment || !assignment.published) {
    throw new AppError('Assignment not found.', 404);
  }

  if (!req.studentCohortIds?.includes(String(assignment.cohort))) {
    throw new AppError('You are not enrolled in the cohort for this assignment.', 403);
  }

  if (!req.file && !externalLink.trim()) {
    throw new AppError('Please upload a submission file or provide a project/repository URL.', 400);
  }

  const existing = await Submission.findOne({
    assignment: assignment._id,
    student: req.user._id,
  });

  if (existing && !assignment.allowResubmission) {
    throw new AppError('Resubmission is disabled for this assignment.', 400);
  }

  let fileUrl = existing?.fileUrl || '';
  let fileName = existing?.fileName || '';
  let cloudinaryPublicId = existing?.cloudinaryPublicId || '';

  if (req.file) {
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, {
      folder: `solven/submissions/${assignment._id}`,
      originalName: req.file.originalname,
      resourceType: 'raw',
    });
    fileUrl = uploaded.url;
    fileName = req.file.originalname;
    cloudinaryPublicId = uploaded.publicId;
  }

  const now = new Date();
  const isLate = now > new Date(assignment.dueDate);
  const status = isLate ? ASSIGNMENT_STATUSES.LATE : ASSIGNMENT_STATUSES.SUBMITTED;

  let submission;
  if (existing) {
    existing.fileUrl = fileUrl;
    existing.fileName = fileName;
    existing.cloudinaryPublicId = cloudinaryPublicId;
    existing.externalLink = externalLink.trim() || existing.externalLink;
    existing.studentNotes = studentNotes.trim();
    existing.submittedAt = now;
    existing.isLate = isLate;
    existing.status = status;
    existing.attemptCount = (existing.attemptCount || 1) + 1;
    await existing.save();
    submission = existing;
  } else {
    submission = await Submission.create({
      assignment: assignment._id,
      student: req.user._id,
      cohort: assignment.cohort,
      status,
      fileUrl,
      fileName,
      cloudinaryPublicId,
      externalLink: externalLink.trim(),
      studentNotes: studentNotes.trim(),
      submittedAt: now,
      isLate,
      maxScore: assignment.maxScore,
    });
  }

  await notifyCohortInstructors(assignment.cohort, {
    title: existing ? `Assignment Resubmitted: ${assignment.title}` : `New Assignment Submission: ${assignment.title}`,
    message: `${req.user.fullName} submitted work for "${assignment.title}"${isLate ? ' (Late)' : ''}.`,
    type: 'assignment',
    link: '/instructor/assignments',
  });

  return sendSuccess(res, {
    statusCode: existing ? 200 : 201,
    message: isLate
      ? 'Assignment submitted (marked as Late past deadline).'
      : 'Assignment submitted successfully.',
    data: submission,
  });
});

exports.listSubmissionsForAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.assignmentId);
  if (!assignment) throw new AppError('Assignment not found.', 404);

  await assertInstructorCohortAccess(req.user, assignment.cohort);

  const submissions = await Submission.find({ assignment: assignment._id })
    .populate('student', 'fullName email avatarUrl')
    .populate('gradedBy', 'fullName')
    .sort({ submittedAt: -1 })
    .lean();

  return sendSuccess(res, { data: submissions, meta: { assignment } });
});

exports.listAllSubmissions = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === ROLES.INSTRUCTOR) {
    const myCohorts = await Cohort.find({ instructors: req.user._id }).select('_id').lean();
    filter.cohort = { $in: myCohorts.map((c) => c._id) };
  }
  if (req.query.cohortId) {
    if (req.user.role === ROLES.INSTRUCTOR) {
      await assertInstructorCohortAccess(req.user, req.query.cohortId);
    }
    filter.cohort = req.query.cohortId;
  }
  if (req.query.status) filter.status = req.query.status;

  const submissions = await Submission.find(filter)
    .populate('student', 'fullName email avatarUrl')
    .populate('assignment', 'title dueDate maxScore')
    .populate('cohort', 'name code')
    .populate('gradedBy', 'fullName')
    .sort({ submittedAt: -1 })
    .limit(100)
    .lean();

  return sendSuccess(res, { data: submissions });
});

exports.gradeSubmission = asyncHandler(async (req, res) => {
  const { grade, feedback = '', status = ASSIGNMENT_STATUSES.GRADED } = req.body;
  const submission = await Submission.findById(req.params.id)
    .populate('assignment', 'title maxScore cohort')
    .populate('student', 'fullName email preferences');

  if (!submission) throw new AppError('Submission not found.', 404);

  await assertInstructorCohortAccess(req.user, submission.cohort);

  if (status === ASSIGNMENT_STATUSES.GRADED) {
    const numericGrade = Number(grade);
    if (Number.isNaN(numericGrade) || numericGrade < 0 || numericGrade > submission.assignment.maxScore) {
      throw new AppError(
        `Grade must be a number between 0 and ${submission.assignment.maxScore}.`,
        400
      );
    }
    submission.grade = numericGrade;
    submission.maxScore = submission.assignment.maxScore;
    submission.gradedBy = req.user._id;
    submission.gradedAt = new Date();
  }

  submission.status = status;
  submission.feedback = feedback.trim();
  await submission.save();

  if (status === ASSIGNMENT_STATUSES.GRADED) {
    await createNotification({
      recipient: submission.student._id,
      title: `Assignment Graded: ${submission.assignment.title}`,
      message: `You scored ${submission.grade}/${submission.maxScore}.${submission.feedback ? ` Feedback: ${submission.feedback}` : ''}`,
      type: 'grade',
      link: '/student/assignments',
    });

    if (submission.student.preferences?.emailNotifications !== false) {
      await emailTemplates.assignmentGraded({
        to: submission.student.email,
        fullName: submission.student.fullName,
        title: submission.assignment.title,
        grade: submission.grade,
        maxScore: submission.maxScore,
        feedback: submission.feedback,
      });
    }
  }

  return sendSuccess(res, {
    message: 'Submission graded successfully.',
    data: submission,
  });
});
