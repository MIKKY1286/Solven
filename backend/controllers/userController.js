const { User, Enrollment, Payment, Attendance, Application } = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const { ROLES, ADMIN_PERMISSIONS } = require('../utils/constants');
const { hashPassword } = require('../services/authTokenService');
const { logAudit } = require('../services/auditService');

exports.listStudents = asyncHandler(async (req, res) => {
  const { search = '', programmeId, cohortId, status, page = 1, limit = 20 } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

  let studentIdsFilter = null;
  if (programmeId || cohortId) {
    const enrollQuery = {};
    if (programmeId) enrollQuery.programme = programmeId;
    if (cohortId) enrollQuery.cohort = cohortId;
    const enrollments = await Enrollment.find(enrollQuery).select('student').lean();
    studentIdsFilter = enrollments.map((e) => e.student);
  }

  const query = { role: ROLES.STUDENT };
  if (status) query.status = status;
  if (studentIdsFilter !== null) {
    query._id = { $in: studentIdsFilter };
  }
  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ fullName: regex }, { email: regex }, { phone: regex }];
  }

  const [students, total] = await Promise.all([
    User.find(query)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    User.countDocuments(query),
  ]);

  const ids = students.map((s) => s._id);
  const enrollments = await Enrollment.find({ student: { $in: ids } })
    .populate('programme', 'title slug')
    .populate('cohort', 'name code status')
    .lean();

  const enrollMap = {};
  for (const e of enrollments) {
    const k = String(e.student);
    if (!enrollMap[k]) enrollMap[k] = [];
    enrollMap[k].push(e);
  }

  const enriched = students.map((s) => ({
    ...s,
    enrollments: enrollMap[String(s._id)] || [],
  }));

  return sendSuccess(res, {
    data: enriched,
    meta: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) },
  });
});

exports.getStudentDetail = asyncHandler(async (req, res) => {
  const student = await User.findOne({ _id: req.params.id, role: ROLES.STUDENT }).lean();
  if (!student) throw new AppError('Student not found.', 404);

  const [enrollments, applications, payments, attendanceRecords] = await Promise.all([
    Enrollment.find({ student: student._id })
      .populate('programme', 'title slug durationLabel')
      .populate('cohort', 'name code startDate endDate status')
      .lean(),
    Application.find({ applicantUser: student._id })
      .populate('programme', 'title')
      .populate('cohort', 'name code')
      .sort({ createdAt: -1 })
      .lean(),
    Payment.find({ user: student._id })
      .populate('programme', 'title')
      .populate('cohort', 'name')
      .sort({ createdAt: -1 })
      .lean(),
    Attendance.find({ student: student._id })
      .populate('classSession', 'title scheduledDate startTime')
      .sort({ markedAt: -1 })
      .lean(),
  ]);

  const totalSessions = attendanceRecords.length;
  const attendedCount = attendanceRecords.filter((a) => ['present', 'late'].includes(a.status)).length;
  const attendanceRate = totalSessions ? Math.round((attendedCount / totalSessions) * 100) : 0;

  return sendSuccess(res, {
    data: {
      student,
      enrollments,
      applications,
      payments,
      attendance: {
        rate: attendanceRate,
        totalSessions,
        records: attendanceRecords,
      },
    },
  });
});

exports.updateUserStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['active', 'suspended', 'inactive'].includes(status)) {
    throw new AppError('Invalid account status.', 400);
  }

  const target = await User.findById(req.params.id);
  if (!target) throw new AppError('User not found.', 404);

  if (target.role === ROLES.SUPER_ADMIN) {
    throw new AppError('Super Admin accounts cannot be suspended via this endpoint.', 403);
  }
  if (target.role === ROLES.ADMIN && req.user.role !== ROLES.SUPER_ADMIN) {
    throw new AppError('Only the Super Admin can manage administrator accounts.', 403);
  }

  target.status = status;
  await target.save();

  await logAudit({
    req,
    action: status === 'active' ? 'user.reactivate' : 'user.suspend',
    resourceType: 'User',
    resourceId: target._id,
    summary: `Updated user ${target.email} status to ${status}`,
    details: { targetRole: target.role, status },
  });

  return sendSuccess(res, {
    message: `User account ${status === 'active' ? 'reactivated' : 'updated to ' + status}.`,
    data: target,
  });
});

// ========================
// SUPER ADMIN ONLY: ADMINISTRATOR MANAGEMENT
// ========================

exports.listAdministrators = asyncHandler(async (req, res) => {
  const admins = await User.find({ role: { $in: [ROLES.ADMIN, ROLES.SUPER_ADMIN] } })
    .sort({ role: -1, createdAt: -1 })
    .lean();

  return sendSuccess(res, {
    data: admins,
    meta: { availablePermissions: ADMIN_PERMISSIONS },
  });
});

exports.createAdministrator = asyncHandler(async (req, res) => {
  const { fullName, email, phone = '', password, permissions = [] } = req.body;
  if (!fullName || !email) {
    throw new AppError('Full name and email are required.', 400);
  }

  const validPermissions = permissions.filter((p) => ADMIN_PERMISSIONS.includes(p));
  const normalizedEmail = email.toLowerCase().trim();

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('A user with this email already exists.', 409);
  }
  if (!password || password.length < 8) {
    throw new AppError('A temporary password of at least 8 characters is required.', 400);
  }

  const passwordHash = await hashPassword(password);

  const adminUser = await User.create({
    email: normalizedEmail,
    passwordHash,
    authProvider: 'local',
    fullName: fullName.trim(),
    phone: phone.trim(),
    role: ROLES.ADMIN,
    permissions: validPermissions,
    status: 'active',
    createdBy: req.user._id,
  });

  await logAudit({
    req,
    action: 'admin.create',
    resourceType: 'User',
    resourceId: adminUser._id,
    summary: `Created administrator ${adminUser.email}`,
    details: { permissions: validPermissions },
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Administrator account created successfully.',
    data: adminUser,
  });
});

exports.updateAdministratorPermissions = asyncHandler(async (req, res) => {
  const { permissions, fullName, phone, status } = req.body;
  const adminUser = await User.findOne({ _id: req.params.id, role: ROLES.ADMIN });
  if (!adminUser) {
    throw new AppError('Administrator account not found.', 404);
  }

  if (Array.isArray(permissions)) {
    adminUser.permissions = permissions.filter((p) => ADMIN_PERMISSIONS.includes(p));
  }
  if (typeof fullName === 'string' && fullName.trim()) adminUser.fullName = fullName.trim();
  if (typeof phone === 'string') adminUser.phone = phone.trim();
  if (status && ['active', 'suspended', 'inactive'].includes(status)) adminUser.status = status;

  await adminUser.save();

  await logAudit({
    req,
    action: 'admin.update_permissions',
    resourceType: 'User',
    resourceId: adminUser._id,
    summary: `Updated permissions for administrator ${adminUser.email}`,
    details: { permissions: adminUser.permissions, status: adminUser.status },
  });

  return sendSuccess(res, {
    message: 'Administrator updated successfully.',
    data: adminUser,
  });
});
