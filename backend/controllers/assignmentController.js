const { Assignment, Submission, Cohort } = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const { ROLES, ASSIGNMENT_STATUSES } = require('../utils/constants');
const { assertInstructorCohortAccess } = require('../middleware/authMiddleware');
const { uploadBufferToCloudinary } = require('../services/cloudinaryService');
const { notifyCohortStudents } = require('../services/notificationService');
const { emailTemplates } = require('../services/emailService');

exports.listAssignments = asyncHandler(async (req, res) => {
  const { cohortId } = req.query;
  const filter = {};

  if (req.user.role === ROLES.STUDENT) {
    filter.cohort = { $in: req.studentCohortIds || [] };
    filter.published = true;
    if (cohortId) {
      if (!req.studentCohortIds.includes(String(cohortId))) {
        throw new AppError('You are not enrolled in this cohort.', 403);
      }
      filter.cohort = cohortId;
    }
  } else if (req.user.role === ROLES.INSTRUCTOR) {
    const myCohorts = await Cohort.find({ instructors: req.user._id }).select('_id').lean();
    const myIds = myCohorts.map((c) => String(c._id));
    if (cohortId) {
      if (!myIds.includes(String(cohortId))) {
        throw new AppError('You are not assigned to this cohort.', 403);
      }
      filter.cohort = cohortId;
    } else {
      filter.cohort = { $in: myIds };
    }
  } else if (cohortId) {
    filter.cohort = cohortId;
  }

  const assignments = await Assignment.find(filter)
    .populate('cohort', 'name code')
    .populate('programme', 'title')
    .populate('instructor', 'fullName email')
    .populate('module', 'order title')
    .sort({ dueDate: 1 })
    .lean();

  if (req.user.role === ROLES.STUDENT) {
    const subs = await Submission.find({
      student: req.user._id,
      assignment: { $in: assignments.map((a) => a._id) },
    }).lean();
    const subMap = new Map(subs.map((s) => [String(s.assignment), s]));

    const enriched = assignments.map((a) => {
      const sub = subMap.get(String(a._id)) || null;
      return {
        ...a,
        mySubmission: sub,
        submissionStatus: sub ? sub.status : ASSIGNMENT_STATUSES.NOT_STARTED,
      };
    });
    return sendSuccess(res, { data: enriched });
  }

  // For instructors & admins, include submission counts
  const assignmentIds = assignments.map((a) => a._id);
  const subCounts = await Submission.aggregate([
    { $match: { assignment: { $in: assignmentIds } } },
    {
      $group: {
        _id: '$assignment',
        totalSubmissions: { $sum: 1 },
        gradedCount: {
          $sum: { $cond: [{ $eq: ['$status', ASSIGNMENT_STATUSES.GRADED] }, 1, 0] },
        },
      },
    },
  ]);
  const countMap = new Map(subCounts.map((c) => [String(c._id), c]));

  const enriched = assignments.map((a) => ({
    ...a,
    submissionStats: countMap.get(String(a._id)) || { totalSubmissions: 0, gradedCount: 0 },
  }));

  return sendSuccess(res, { data: enriched });
});

exports.createAssignment = asyncHandler(async (req, res) => {
  const {
    title,
    instructions,
    cohortId,
    moduleId = null,
    dueDate,
    maxScore = 100,
    submissionTypes,
    submissionRequirements = '',
    allowResubmission = true,
  } = req.body;

  if (!title || !instructions || !cohortId || !dueDate) {
    throw new AppError('Title, instructions, cohort, and deadline are required.', 400);
  }

  await assertInstructorCohortAccess(req.user, cohortId);

  const cohort = await Cohort.findById(cohortId);
  if (!cohort) throw new AppError('Cohort not found.', 404);

  const attachments = [];
  if (req.file) {
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, {
      folder: `solven/assignments/${cohort.code}`,
      originalName: req.file.originalname,
      resourceType: 'raw',
    });
    attachments.push({
      fileName: req.file.originalname,
      fileUrl: uploaded.url,
      cloudinaryPublicId: uploaded.publicId,
      fileSize: req.file.size,
    });
  }

  let parsedTypes = ['file', 'link'];
  if (Array.isArray(submissionTypes)) parsedTypes = submissionTypes;
  else if (typeof submissionTypes === 'string' && submissionTypes.trim()) {
    parsedTypes = submissionTypes.split(',').map((s) => s.trim());
  }

  const assignment = await Assignment.create({
    title: title.trim(),
    instructions: instructions.trim(),
    cohort: cohort._id,
    programme: cohort.programme,
    module: moduleId || null,
    instructor: req.user._id,
    dueDate: new Date(dueDate),
    maxScore: Number(maxScore) || 100,
    submissionTypes: parsedTypes,
    submissionRequirements,
    allowResubmission: allowResubmission === true || allowResubmission === 'true',
    attachments,
    published: true,
  });

  const dueDateStr = new Date(dueDate).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const students = await notifyCohortStudents(cohort._id, {
    title: `New Assignment: ${assignment.title}`,
    message: `Due ${dueDateStr} (${cohort.name}).`,
    type: 'assignment',
    link: '/student/assignments',
  });

  const emails = students.filter((s) => s.preferences?.emailNotifications !== false).map((s) => s.email);
  if (emails.length) {
    await emailTemplates.assignmentPublished({
      to: emails,
      title: assignment.title,
      cohortName: cohort.name,
      dueDateStr,
    });
  }

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Assignment created and published.',
    data: assignment,
  });
});

exports.updateAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) throw new AppError('Assignment not found.', 404);

  await assertInstructorCohortAccess(req.user, assignment.cohort);

  const fields = [
    'title',
    'instructions',
    'dueDate',
    'maxScore',
    'submissionTypes',
    'submissionRequirements',
    'allowResubmission',
    'published',
  ];
  for (const f of fields) {
    if (req.body[f] !== undefined) {
      assignment[f] = f === 'dueDate' ? new Date(req.body[f]) : req.body[f];
    }
  }
  await assignment.save();

  return sendSuccess(res, { message: 'Assignment updated.', data: assignment });
});

exports.deleteAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) throw new AppError('Assignment not found.', 404);

  await assertInstructorCohortAccess(req.user, assignment.cohort);
  await Submission.deleteMany({ assignment: assignment._id });
  await assignment.deleteOne();

  return sendSuccess(res, { message: 'Assignment deleted.' });
});
