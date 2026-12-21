const { LearningMaterial, Cohort } = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const { ROLES } = require('../utils/constants');
const { assertInstructorCohortAccess } = require('../middleware/authMiddleware');
const { uploadBufferToCloudinary, deleteFromCloudinary } = require('../services/cloudinaryService');

function inferResourceType(originalname = '', mimeType = '') {
  const lower = originalname.toLowerCase();
  if (lower.endsWith('.pdf') || mimeType === 'application/pdf') return 'pdf';
  if (/\.(png|jpg|jpeg|webp|gif|svg)$/.test(lower) || mimeType.startsWith('image/')) return 'image';
  if (/\.(mp4|webm|mov)$/.test(lower) || mimeType.startsWith('video/')) return 'video';
  if (/\.(zip|tar|gz)$/.test(lower)) return 'zip';
  if (/\.(js|jsx|ts|tsx|html|css|json|py|sql)$/.test(lower)) return 'code';
  return 'document';
}

exports.listMaterials = asyncHandler(async (req, res) => {
  const { cohortId, resourceType, search = '' } = req.query;
  const filter = {};

  if (req.user.role === ROLES.STUDENT) {
    filter.cohort = { $in: req.studentCohortIds || [] };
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

  if (resourceType) filter.resourceType = resourceType;
  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ title: regex }, { description: regex }];
  }

  const materials = await LearningMaterial.find(filter)
    .populate('cohort', 'name code')
    .populate('programme', 'title')
    .populate('module', 'order title')
    .populate('uploadedBy', 'fullName role')
    .sort({ createdAt: -1 })
    .lean();

  return sendSuccess(res, { data: materials });
});

exports.createMaterial = asyncHandler(async (req, res) => {
  const { title, description = '', cohortId, moduleId = null, resourceType, externalUrl = '' } = req.body;

  if (!title || !cohortId) {
    throw new AppError('Title and cohort are required.', 400);
  }

  await assertInstructorCohortAccess(req.user, cohortId);

  const cohort = await Cohort.findById(cohortId);
  if (!cohort) throw new AppError('Cohort not found.', 404);

  let fileUrl = '';
  let cloudinaryPublicId = '';
  let fileName = '';
  let fileSize = 0;
  let mimeType = '';
  let resolvedType = resourceType || 'link';

  if (req.file) {
    resolvedType = resourceType || inferResourceType(req.file.originalname, req.file.mimetype);
    const cloudResType =
      resolvedType === 'image' ? 'image' : resolvedType === 'video' ? 'video' : 'raw';
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, {
      folder: `solven/materials/${cohort.code}`,
      originalName: req.file.originalname,
      resourceType: cloudResType,
    });
    fileUrl = uploaded.url;
    cloudinaryPublicId = uploaded.publicId;
    fileName = req.file.originalname;
    fileSize = req.file.size;
    mimeType = req.file.mimetype;
  } else if (externalUrl && externalUrl.trim()) {
    resolvedType = resourceType || 'link';
  } else {
    throw new AppError('Please upload a file or provide an external resource URL.', 400);
  }

  const material = await LearningMaterial.create({
    title: title.trim(),
    description: description.trim(),
    cohort: cohort._id,
    programme: cohort.programme,
    module: moduleId || null,
    uploadedBy: req.user._id,
    resourceType: resolvedType,
    fileUrl,
    cloudinaryPublicId,
    fileName,
    fileSize,
    mimeType,
    externalUrl: externalUrl.trim(),
  });

  const populated = await LearningMaterial.findById(material._id)
    .populate('cohort', 'name code')
    .populate('uploadedBy', 'fullName');

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Learning material added successfully.',
    data: populated,
  });
});

exports.deleteMaterial = asyncHandler(async (req, res) => {
  const material = await LearningMaterial.findById(req.params.id);
  if (!material) throw new AppError('Learning material not found.', 404);

  await assertInstructorCohortAccess(req.user, material.cohort);

  if (material.cloudinaryPublicId) {
    await deleteFromCloudinary(
      material.cloudinaryPublicId,
      material.resourceType === 'image' ? 'image' : material.resourceType === 'video' ? 'video' : 'raw'
    );
  }
  await material.deleteOne();

  return sendSuccess(res, { message: 'Learning material deleted.' });
});
