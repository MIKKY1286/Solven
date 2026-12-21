const { Programme, LearningModule, Cohort } = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const { logAudit } = require('../services/auditService');

function slugify(str) {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

exports.listProgrammes = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.published === 'true') filter.published = true;
  if (req.query.published === 'false') filter.published = false;

  const programmes = await Programme.find(filter).sort({ displayOrder: 1, createdAt: 1 }).lean();
  const ids = programmes.map((p) => p._id);

  const [modules, cohortCounts] = await Promise.all([
    LearningModule.find({ programme: { $in: ids } }).sort({ order: 1 }).lean(),
    Cohort.aggregate([
      { $match: { programme: { $in: ids } } },
      { $group: { _id: '$programme', count: { $sum: 1 } } },
    ]),
  ]);

  const moduleMap = {};
  for (const m of modules) {
    const k = String(m.programme);
    if (!moduleMap[k]) moduleMap[k] = [];
    moduleMap[k].push(m);
  }
  const cohortCountMap = Object.fromEntries(cohortCounts.map((c) => [String(c._id), c.count]));

  const data = programmes.map((p) => ({
    ...p,
    modules: moduleMap[String(p._id)] || [],
    cohortCount: cohortCountMap[String(p._id)] || 0,
  }));

  return sendSuccess(res, { data });
});

exports.getProgramme = asyncHandler(async (req, res) => {
  const programme = await Programme.findById(req.params.id).lean();
  if (!programme) throw new AppError('Programme not found.', 404);
  const modules = await LearningModule.find({ programme: programme._id }).sort({ order: 1 }).lean();
  return sendSuccess(res, { data: { ...programme, modules } });
});

exports.createProgramme = asyncHandler(async (req, res) => {
  const body = req.body;
  if (!body.title || !body.shortDescription || !body.description) {
    throw new AppError('Title, short description, and full description are required.', 400);
  }

  const slug = body.slug ? slugify(body.slug) : slugify(body.title);
  const programme = await Programme.create({
    ...body,
    slug,
    createdBy: req.user._id,
  });

  if (Array.isArray(body.modules) && body.modules.length) {
    const modDocs = body.modules.map((m, idx) => ({
      programme: programme._id,
      order: m.order || idx + 1,
      title: m.title,
      summary: m.summary || '',
      objectives: m.objectives || [],
      lessons: m.lessons || [],
      published: m.published !== false,
    }));
    await LearningModule.insertMany(modDocs);
  }

  await logAudit({
    req,
    action: 'programme.create',
    resourceType: 'Programme',
    resourceId: programme._id,
    summary: `Created programme ${programme.title}`,
  });

  const modules = await LearningModule.find({ programme: programme._id }).sort({ order: 1 }).lean();
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Programme created successfully.',
    data: { ...programme.toObject(), modules },
  });
});

exports.updateProgramme = asyncHandler(async (req, res) => {
  const programme = await Programme.findById(req.params.id);
  if (!programme) throw new AppError('Programme not found.', 404);

  const allowedFields = [
    'title',
    'slug',
    'tagline',
    'shortDescription',
    'description',
    'level',
    'durationWeeks',
    'durationLabel',
    'weeklyCommitment',
    'fee',
    'currency',
    'paymentOptions',
    'technologies',
    'outcomes',
    'prerequisites',
    'published',
    'displayOrder',
  ];

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      programme[field] = field === 'slug' ? slugify(req.body[field]) : req.body[field];
    }
  }
  await programme.save();

  await logAudit({
    req,
    action: 'programme.update',
    resourceType: 'Programme',
    resourceId: programme._id,
    summary: `Updated programme ${programme.title}`,
  });

  const modules = await LearningModule.find({ programme: programme._id }).sort({ order: 1 }).lean();
  return sendSuccess(res, {
    message: 'Programme updated successfully.',
    data: { ...programme.toObject(), modules },
  });
});

exports.deleteProgramme = asyncHandler(async (req, res) => {
  const programme = await Programme.findById(req.params.id);
  if (!programme) throw new AppError('Programme not found.', 404);

  const activeCohorts = await Cohort.countDocuments({ programme: programme._id });
  if (activeCohorts > 0) {
    throw new AppError('Cannot delete a programme that has cohorts linked to it. Unpublish it instead.', 400);
  }

  await LearningModule.deleteMany({ programme: programme._id });
  await programme.deleteOne();

  await logAudit({
    req,
    action: 'programme.delete',
    resourceType: 'Programme',
    resourceId: programme._id,
    summary: `Deleted programme ${programme.title}`,
  });

  return sendSuccess(res, { message: 'Programme deleted successfully.' });
});

// ========================
// CURRICULUM MODULE MANAGEMENT
// ========================

exports.addModule = asyncHandler(async (req, res) => {
  const programme = await Programme.findById(req.params.id);
  if (!programme) throw new AppError('Programme not found.', 404);

  const existingCount = await LearningModule.countDocuments({ programme: programme._id });
  const mod = await LearningModule.create({
    programme: programme._id,
    order: req.body.order || existingCount + 1,
    title: req.body.title,
    summary: req.body.summary || '',
    objectives: req.body.objectives || [],
    lessons: req.body.lessons || [],
    published: req.body.published !== false,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Curriculum module added.',
    data: mod,
  });
});

exports.updateModule = asyncHandler(async (req, res) => {
  const mod = await LearningModule.findOne({
    _id: req.params.moduleId,
    programme: req.params.id,
  });
  if (!mod) throw new AppError('Learning module not found.', 404);

  const fields = ['order', 'title', 'summary', 'objectives', 'lessons', 'published'];
  for (const f of fields) {
    if (req.body[f] !== undefined) mod[f] = req.body[f];
  }
  await mod.save();

  return sendSuccess(res, { message: 'Curriculum module updated.', data: mod });
});

exports.deleteModule = asyncHandler(async (req, res) => {
  const mod = await LearningModule.findOneAndDelete({
    _id: req.params.moduleId,
    programme: req.params.id,
  });
  if (!mod) throw new AppError('Learning module not found.', 404);
  return sendSuccess(res, { message: 'Curriculum module deleted.' });
});
