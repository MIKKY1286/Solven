const {
  Programme,
  LearningModule,
  Cohort,
  InstructorProfile,
  Setting,
  ContactInquiry,
} = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const { sendEmail } = require('../services/emailService');
const { notifyAdmins } = require('../services/notificationService');

async function getOrCreateSettings() {
  let settings = await Setting.findOne({ key: 'platform' });
  if (!settings) {
    settings = await Setting.create({ key: 'platform' });
  }
  return settings;
}

exports.getHomeData = asyncHandler(async (req, res) => {
  const [programmes, cohorts, instructors, settings] = await Promise.all([
    Programme.find({ published: true }).sort({ displayOrder: 1, createdAt: 1 }).lean(),
    Cohort.find({ status: { $in: ['upcoming', 'active'] } })
      .populate('programme', 'title slug fee currency durationLabel paymentOptions')
      .sort({ startDate: 1 })
      .lean(),
    InstructorProfile.find({ published: true })
      .populate('user', 'fullName avatarUrl status')
      .sort({ displayOrder: 1, createdAt: 1 })
      .lean(),
    getOrCreateSettings(),
  ]);

  const programmeIds = programmes.map((p) => p._id);
  const modules = await LearningModule.find({ programme: { $in: programmeIds }, published: true })
    .sort({ order: 1 })
    .lean();

  const modulesByProgramme = {};
  for (const mod of modules) {
    const key = String(mod.programme);
    if (!modulesByProgramme[key]) modulesByProgramme[key] = [];
    modulesByProgramme[key].push(mod);
  }

  const enrichedProgrammes = programmes.map((p) => ({
    ...p,
    modules: modulesByProgramme[String(p._id)] || [],
  }));

  const publishedInstructors = instructors
    .filter((i) => i.user && i.user.status === 'active')
    .map((i) => ({
      _id: i._id,
      fullName: i.user.fullName,
      avatarUrl: i.avatarUrl || i.user.avatarUrl || '',
      professionalTitle: i.professionalTitle,
      bio: i.bio,
      expertise: i.expertise,
      yearsExperience: i.yearsExperience,
      linkedinUrl: i.linkedinUrl,
      githubUrl: i.githubUrl,
      portfolioUrl: i.portfolioUrl,
    }));

  const publishedTestimonials = (settings.testimonials || []).filter((t) => t.published);
  const publishedFaqs = (settings.faqs || [])
    .filter((f) => f.published)
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  return sendSuccess(res, {
    data: {
      branding: settings.branding,
      registration: settings.registration,
      payment: {
        defaultCurrency: settings.payment?.defaultCurrency || 'NGN',
        allowDeposits: settings.payment?.allowDeposits,
        allowInstalments: settings.payment?.allowInstalments,
        paymentInstructions: settings.payment?.paymentInstructions,
      },
      programmes: enrichedProgrammes,
      cohorts: cohorts.map((c) => ({
        ...c,
        availableSlots: Math.max(0, c.capacity - (c.enrolledCount || 0)),
      })),
      instructors: publishedInstructors,
      testimonials: publishedTestimonials,
      faqs: publishedFaqs,
    },
  });
});

exports.getProgrammeBySlug = asyncHandler(async (req, res) => {
  const programme = await Programme.findOne({ slug: req.params.slug, published: true }).lean();
  if (!programme) {
    throw new AppError('Programme not found.', 404);
  }

  const [modules, cohorts] = await Promise.all([
    LearningModule.find({ programme: programme._id, published: true }).sort({ order: 1 }).lean(),
    Cohort.find({ programme: programme._id, status: { $in: ['upcoming', 'active'] } })
      .sort({ startDate: 1 })
      .lean(),
  ]);

  return sendSuccess(res, {
    data: {
      ...programme,
      modules,
      cohorts: cohorts.map((c) => ({
        ...c,
        availableSlots: Math.max(0, c.capacity - (c.enrolledCount || 0)),
      })),
    },
  });
});

exports.getOpenCohorts = asyncHandler(async (req, res) => {
  const filter = { status: { $in: ['upcoming', 'active'] } };
  if (req.query.programmeId) {
    filter.programme = req.query.programmeId;
  }

  const cohorts = await Cohort.find(filter)
    .populate('programme', 'title slug fee currency durationLabel paymentOptions')
    .sort({ startDate: 1 })
    .lean();

  return sendSuccess(res, {
    data: cohorts.map((c) => ({
      ...c,
      effectiveFee: c.feeOverride != null ? c.feeOverride : c.programme?.fee || 0,
      effectiveDeposit:
        c.depositOverride != null
          ? c.depositOverride
          : c.programme?.paymentOptions?.depositAmount || 0,
      availableSlots: Math.max(0, c.capacity - (c.enrolledCount || 0)),
    })),
  });
});

exports.submitContactInquiry = asyncHandler(async (req, res) => {
  const { fullName, email, phone, subject, message } = req.body;
  if (!fullName || !email || !subject || !message) {
    throw new AppError('Full name, email, subject, and message are required.', 400);
  }

  const inquiry = await ContactInquiry.create({
    fullName,
    email,
    phone: phone || '',
    subject,
    message,
  });

  await notifyAdmins({
    title: `New Contact Inquiry: ${subject}`,
    message: `${fullName} (${email}) sent a message: "${message.slice(0, 140)}${message.length > 140 ? '...' : ''}"`,
    type: 'system',
    pathSuffix: '/settings',
  });

  const settings = await getOrCreateSettings();
  if (settings?.branding?.supportEmail) {
    await sendEmail({
      to: settings.branding.supportEmail,
      subject: `[SOLVENN Inquiry] ${subject}`,
      title: 'New Website Contact Inquiry',
      bodyHtml: `<p><strong>From:</strong> ${fullName} (${email}${phone ? `, ${phone}` : ''})</p>
        <p><strong>Subject:</strong> ${subject}</p>
        <p>${message.replace(/\n/g, '<br/>')}</p>`,
    });
  }

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Your message has been received. Our admissions team will respond shortly.',
    data: { id: inquiry._id },
  });
});
