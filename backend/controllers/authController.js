const { User, Application, Enrollment, InstructorProfile, Notification } = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const { ROLES } = require('../utils/constants');
const { hashPassword, comparePassword, signAuthToken } = require('../services/authTokenService');
const { uploadBufferToCloudinary } = require('../services/cloudinaryService');

async function buildAuthPayload(user) {
  const [applications, enrollments, instructorProfile, unreadNotifications] = await Promise.all([
    Application.find({ applicantUser: user._id })
      .populate('programme', 'title slug fee currency durationLabel')
      .populate('cohort', 'name code startDate endDate status')
      .sort({ createdAt: -1 })
      .lean(),
    Enrollment.find({ student: user._id })
      .populate('programme', 'title slug durationLabel')
      .populate('cohort', 'name code startDate endDate status scheduleSummary')
      .sort({ createdAt: -1 })
      .lean(),
    user.role === ROLES.INSTRUCTOR
      ? InstructorProfile.findOne({ user: user._id }).lean()
      : Promise.resolve(null),
    Notification.countDocuments({ recipient: user._id, read: false }),
  ]);

  const hasApprovedEnrollment = enrollments.some((e) => ['active', 'completed'].includes(e.status));

  return {
    user: {
      _id: user._id,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      avatarUrl: user.avatarUrl,
      role: user.role,
      permissions: user.permissions || [],
      status: user.status,
      authProvider: user.authProvider || 'local',
      preferences: user.preferences,
      createdAt: user.createdAt,
    },
    hasApprovedEnrollment,
    applications,
    enrollments,
    instructorProfile,
    unreadNotifications,
  };
}

/**
 * MongoDB Email & Password Registration.
 * SECURITY: Never trusts role submitted by client; always creates role 'student'.
 */
exports.registerLocal = asyncHandler(async (req, res) => {
  const { fullName, email, password, phone = '', avatarUrl = '' } = req.body;

  if (!fullName || !email || !password) {
    throw new AppError('Full name, email, and password are required.', 400);
  }
  if (password.length < 8) {
    throw new AppError('Password must be at least 8 characters long.', 400);
  }

  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('An account with this email address already exists. Please sign in instead.', 409);
  }

  const passwordHash = await hashPassword(password);
  const user = await User.create({
    email: normalizedEmail,
    passwordHash,
    authProvider: 'local',
    fullName: fullName.trim(),
    phone: phone.trim(),
    avatarUrl: avatarUrl.trim(),
    role: ROLES.STUDENT,
    permissions: [],
    status: 'active',
    lastLoginAt: new Date(),
  });

  const token = signAuthToken(user);
  const payload = await buildAuthPayload(user);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Account created successfully.',
    data: { token, ...payload },
  });
});

/**
 * MongoDB Email & Password Login.
 */
exports.loginLocal = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    throw new AppError('Email and password are required.', 400);
  }

  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (user.status === 'suspended' || user.status === 'inactive') {
    throw new AppError('Your account has been suspended. Please contact SOLVENN administration.', 403);
  }

  if (!user.passwordHash) {
    throw new AppError(
      'This account uses Google Sign-In. Please click "Continue with Google" to sign in.',
      400
    );
  }

  const matches = await comparePassword(password, user.passwordHash);
  if (!matches) {
    throw new AppError('Invalid email or password.', 401);
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signAuthToken(user);
  const payload = await buildAuthPayload(user);

  return sendSuccess(res, {
    message: 'Signed in successfully.',
    data: { token, ...payload },
  });
});

/**
 * Firebase Google Sign-In Exchange (Firebase used EXCLUSIVELY for Google OAuth).
 * Verifies Google token, creates or links the MongoDB user, and returns a SOLVENN JWT.
 */
exports.googleAuth = asyncHandler(async (req, res) => {
  const { uid, email, name, picture } = req.firebaseUser;
  if (!email) {
    throw new AppError('Google account must include a verified email address.', 400);
  }

  const normalizedEmail = email.toLowerCase();
  let user = await User.findOne({ $or: [{ firebaseUid: uid }, { email: normalizedEmail }] });

  if (!user) {
    user = await User.create({
      firebaseUid: uid,
      email: normalizedEmail,
      authProvider: 'google',
      fullName: (name || normalizedEmail.split('@')[0]).trim(),
      avatarUrl: picture || '',
      role: ROLES.STUDENT,
      permissions: [],
      status: 'active',
      lastLoginAt: new Date(),
    });
  } else {
    if (user.status === 'suspended' || user.status === 'inactive') {
      throw new AppError('Your account has been suspended. Please contact SOLVENN administration.', 403);
    }
    if (!user.firebaseUid || user.firebaseUid.startsWith('pending_')) {
      user.firebaseUid = uid;
    }
    if (user.authProvider === 'local') {
      user.authProvider = 'both';
    }
    if (!user.avatarUrl && picture) {
      user.avatarUrl = picture;
    }
    user.lastLoginAt = new Date();
    await user.save();
  }

  const token = signAuthToken(user);
  const payload = await buildAuthPayload(user);

  return sendSuccess(res, {
    message: 'Signed in with Google successfully.',
    data: { token, ...payload },
  });
});

exports.getMe = asyncHandler(async (req, res) => {
  const payload = await buildAuthPayload(req.user);
  return sendSuccess(res, { data: payload });
});

/**
 * Updates own profile fields ONLY. Explicitly ignores role, permissions, and status.
 */
exports.updateMyProfile = asyncHandler(async (req, res) => {
  const { fullName, phone, avatarUrl, preferences } = req.body;
  const user = await User.findById(req.user._id);

  if (typeof fullName === 'string' && fullName.trim()) {
    user.fullName = fullName.trim();
  }
  if (typeof phone === 'string') {
    user.phone = phone.trim();
  }
  if (typeof avatarUrl === 'string') {
    user.avatarUrl = avatarUrl.trim();
  }
  if (preferences && typeof preferences === 'object') {
    user.preferences = {
      emailNotifications:
        typeof preferences.emailNotifications === 'boolean'
          ? preferences.emailNotifications
          : user.preferences?.emailNotifications ?? true,
      classReminders:
        typeof preferences.classReminders === 'boolean'
          ? preferences.classReminders
          : user.preferences?.classReminders ?? true,
      timezone: preferences.timezone || user.preferences?.timezone || 'Africa/Lagos',
    };
  }

  await user.save();
  const payload = await buildAuthPayload(user);
  return sendSuccess(res, { message: 'Profile updated successfully.', data: payload });
});

exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!newPassword || newPassword.length < 8) {
    throw new AppError('New password must be at least 8 characters.', 400);
  }

  const user = await User.findById(req.user._id).select('+passwordHash');
  if (user.passwordHash) {
    const valid = await comparePassword(currentPassword || '', user.passwordHash);
    if (!valid) {
      throw new AppError('Current password is incorrect.', 400);
    }
  }

  user.passwordHash = await hashPassword(newPassword);
  user.authProvider = user.firebaseUid ? 'both' : 'local';
  await user.save();

  return sendSuccess(res, { message: 'Password updated successfully.' });
});

exports.uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please attach an image file.', 400);
  }
  const uploaded = await uploadBufferToCloudinary(req.file.buffer, {
    folder: 'solven/avatars',
    originalName: req.file.originalname,
    resourceType: 'image',
  });

  req.user.avatarUrl = uploaded.url;
  await req.user.save();

  return sendSuccess(res, {
    message: 'Profile picture updated.',
    data: { avatarUrl: uploaded.url },
  });
});
