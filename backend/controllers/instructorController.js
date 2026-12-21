const {
  User,
  InstructorProfile,
  Cohort,
  Enrollment,
  ClassSession,
  Assignment,
  Submission,
} = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const { ROLES } = require('../utils/constants');
const { hashPassword } = require('../services/authTokenService');
const { logAudit } = require('../services/auditService');

exports.listInstructors = asyncHandler(async (req, res) => {
  const profiles = await InstructorProfile.find()
    .populate('user', 'fullName email phone avatarUrl status createdAt')
    .sort({ displayOrder: 1, createdAt: -1 })
    .lean();

  const instructorUserIds = profiles.map((p) => p.user?._id).filter(Boolean);
  const cohorts = await Cohort.find({ instructors: { $in: instructorUserIds } })
    .populate('programme', 'title')
    .select('name code status instructors programme enrolledCount')
    .lean();

  const cohortMap = {};
  for (const c of cohorts) {
    for (const instId of c.instructors) {
      const k = String(instId);
      if (!cohortMap[k]) cohortMap[k] = [];
      cohortMap[k].push(c);
    }
  }

  const data = profiles
    .filter((p) => p.user)
    .map((p) => ({
      ...p,
      assignedCohorts: cohortMap[String(p.user._id)] || [],
    }));

  return sendSuccess(res, { data });
});

exports.createInstructor = asyncHandler(async (req, res) => {
  const {
    fullName,
    email,
    phone = '',
    password,
    professionalTitle,
    bio,
    expertise = [],
    yearsExperience = 3,
    avatarUrl = '',
    linkedinUrl = '',
    githubUrl = '',
    portfolioUrl = '',
    published = false,
    cohortIds = [],
  } = req.body;

  if (!fullName || !email || !professionalTitle || !bio) {
    throw new AppError('Full name, email, professional title, and biography are required.', 400);
  }

  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('A user with this email already exists.', 409);
  }
  if (!password || password.length < 8) {
    throw new AppError('A temporary password (min 8 characters) is required to create the instructor login.', 400);
  }

  const passwordHash = await hashPassword(password);

  const user = await User.create({
    email: normalizedEmail,
    passwordHash,
    authProvider: 'local',
    fullName: fullName.trim(),
    phone: phone.trim(),
    avatarUrl,
    role: ROLES.INSTRUCTOR,
    status: 'active',
    createdBy: req.user._id,
  });

  let profile;
  try {
    profile = await InstructorProfile.create({
      user: user._id,
      professionalTitle: professionalTitle.trim(),
      bio: bio.trim(),
      expertise: Array.isArray(expertise)
        ? expertise
        : String(expertise)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
      yearsExperience: Number(yearsExperience) || 3,
      avatarUrl,
      linkedinUrl,
      githubUrl,
      portfolioUrl,
      published: Boolean(published),
    });
  } catch (err) {
    await User.findByIdAndDelete(user._id).catch(() => {});
    throw err;
  }

  if (Array.isArray(cohortIds) && cohortIds.length) {
    await Cohort.updateMany(
      { _id: { $in: cohortIds } },
      { $addToSet: { instructors: user._id } }
    );
  }

  await logAudit({
    req,
    action: 'instructor.create',
    resourceType: 'InstructorProfile',
    resourceId: profile._id,
    summary: `Created instructor ${user.fullName} (${user.email})`,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Instructor account and profile created successfully.',
    data: { ...profile.toObject(), user },
  });
});

exports.updateInstructor = asyncHandler(async (req, res) => {
  const profile = await InstructorProfile.findById(req.params.id).populate('user');
  if (!profile) throw new AppError('Instructor profile not found.', 404);

  const user = await User.findById(profile.user._id);
  const {
    fullName,
    phone,
    status,
    professionalTitle,
    bio,
    expertise,
    yearsExperience,
    avatarUrl,
    linkedinUrl,
    githubUrl,
    portfolioUrl,
    canManageAttendance,
    canPublishAnnouncements,
    published,
    displayOrder,
    cohortIds,
  } = req.body;

  if (fullName) user.fullName = fullName.trim();
  if (phone !== undefined) user.phone = phone.trim();
  if (avatarUrl !== undefined) user.avatarUrl = avatarUrl;
  if (status && ['active', 'suspended', 'inactive'].includes(status)) user.status = status;
  await user.save();

  if (professionalTitle) profile.professionalTitle = professionalTitle.trim();
  if (bio) profile.bio = bio.trim();
  if (expertise !== undefined) {
    profile.expertise = Array.isArray(expertise)
      ? expertise
      : String(expertise)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
  }
  if (yearsExperience !== undefined) profile.yearsExperience = Number(yearsExperience);
  if (avatarUrl !== undefined) profile.avatarUrl = avatarUrl;
  if (linkedinUrl !== undefined) profile.linkedinUrl = linkedinUrl;
  if (githubUrl !== undefined) profile.githubUrl = githubUrl;
  if (portfolioUrl !== undefined) profile.portfolioUrl = portfolioUrl;
  if (typeof canManageAttendance === 'boolean') profile.canManageAttendance = canManageAttendance;
  if (typeof canPublishAnnouncements === 'boolean')
    profile.canPublishAnnouncements = canPublishAnnouncements;
  if (typeof published === 'boolean') profile.published = published;
  if (displayOrder !== undefined) profile.displayOrder = Number(displayOrder);
  await profile.save();

  if (Array.isArray(cohortIds)) {
    await Cohort.updateMany({ instructors: user._id }, { $pull: { instructors: user._id } });
    if (cohortIds.length) {
      await Cohort.updateMany(
        { _id: { $in: cohortIds } },
        { $addToSet: { instructors: user._id } }
      );
    }
  }

  await logAudit({
    req,
    action: 'instructor.update',
    resourceType: 'InstructorProfile',
    resourceId: profile._id,
    summary: `Updated instructor ${user.fullName}`,
  });

  return sendSuccess(res, {
    message: 'Instructor updated successfully.',
    data: { ...profile.toObject(), user },
  });
});

exports.getInstructorOverview = asyncHandler(async (req, res) => {
  const cohorts = await Cohort.find({ instructors: req.user._id })
    .populate('programme', 'title slug durationLabel')
    .sort({ startDate: -1 })
    .lean();

  const cohortIds = cohorts.map((c) => c._id);
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [totalStudents, upcomingClasses, assignments, recentSubmissions, ungradedCount] =
    await Promise.all([
      Enrollment.countDocuments({ cohort: { $in: cohortIds }, status: 'active' }),
      ClassSession.find({
        cohort: { $in: cohortIds },
        status: { $in: ['scheduled', 'live'] },
        scheduledDate: { $gte: startOfToday },
      })
        .populate('cohort', 'name code')
        .sort({ scheduledDate: 1, startTime: 1 })
        .limit(6)
        .lean(),
      Assignment.countDocuments({ cohort: { $in: cohortIds } }),
      Submission.find({ cohort: { $in: cohortIds } })
        .populate('student', 'fullName email avatarUrl')
        .populate('assignment', 'title maxScore dueDate')
        .populate('cohort', 'name code')
        .sort({ submittedAt: -1 })
        .limit(8)
        .lean(),
      Submission.countDocuments({
        cohort: { $in: cohortIds },
        status: { $in: ['submitted', 'late', 'under_review'] },
      }),
    ]);

  return sendSuccess(res, {
    data: {
      assignedCohortsCount: cohorts.length,
      totalStudents,
      upcomingClassesCount: upcomingClasses.length,
      totalAssignmentsCount: assignments,
      pendingGradingCount: ungradedCount,
      cohorts,
      upcomingClasses,
      recentSubmissions,
    },
  });
});
