const { User, Enrollment, Cohort } = require('../models');
const { verifyAuthToken, verifyFirebaseGoogleIdToken } = require('../services/authTokenService');
const { AppError } = require('../utils/apiResponse');
const { ROLES } = require('../utils/constants');

let testTokenVerifier = null;

function setTestTokenVerifier(fn) {
  if (process.env.NODE_ENV === 'test') {
    testTokenVerifier = fn;
  }
}

/**
 * Verifies a Firebase Google Sign-In ID token ONLY (used on POST /api/auth/google).
 */
async function verifyFirebaseTokenOnly(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const bodyToken = req.body?.idToken || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : bodyToken.trim();

    if (!token) {
      throw new AppError('Google authentication token is required.', 401, 'UNAUTHORIZED');
    }

    const decoded =
      process.env.NODE_ENV === 'test' && typeof testTokenVerifier === 'function'
        ? await testTokenVerifier(token)
        : await verifyFirebaseGoogleIdToken(token);

    req.firebaseUser = {
      uid: decoded.uid,
      email: decoded.email ? decoded.email.toLowerCase() : '',
      name: decoded.name || '',
      picture: decoded.picture || '',
    };
    return next();
  } catch (err) {
    if (err instanceof AppError) return next(err);
    return next(new AppError('Invalid or expired Google authentication token.', 401, 'INVALID_TOKEN'));
  }
}

/**
 * Verifies SOLVENN JWT (issued by MongoDB login/register or Google exchange)
 * AND loads authoritative user record + role + permissions strictly from MongoDB.
 */
async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }
    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError('Authentication token is missing.', 401, 'UNAUTHORIZED');
    }

    let user = null;

    if (process.env.NODE_ENV === 'test' && typeof testTokenVerifier === 'function') {
      const decoded = await testTokenVerifier(token);
      user = await User.findOne({ firebaseUid: decoded.uid });
    } else {
      const payload = verifyAuthToken(token);
      user = await User.findById(payload.sub);
    }

    if (!user) {
      throw new AppError('User account not found.', 401, 'USER_NOT_FOUND');
    }

    if (user.status === 'suspended' || user.status === 'inactive') {
      throw new AppError(
        'Your account has been suspended or deactivated. Contact SOLVENN administration.',
        403,
        'ACCOUNT_SUSPENDED'
      );
    }

    req.user = user;
    return next();
  } catch (err) {
    if (err instanceof AppError) return next(err);
    return next(new AppError('Invalid or expired authentication session. Please sign in again.', 401, 'INVALID_TOKEN'));
  }
}

/**
 * Role-based access control middleware.
 */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action.', 403, 'FORBIDDEN_ROLE'));
    }
    return next();
  };
}

/**
 * Permission-based access control for Administrators.
 * Super Admin always passes. Regular Admins must hold the required permission.
 */
function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
    }
    if (req.user.role === ROLES.SUPER_ADMIN) {
      return next();
    }
    if (
      req.user.role === ROLES.ADMIN &&
      Array.isArray(req.user.permissions) &&
      req.user.permissions.includes(permission)
    ) {
      return next();
    }
    return next(
      new AppError(`Missing required administrative permission: ${permission}`, 403, 'FORBIDDEN_PERMISSION')
    );
  };
}

/**
 * Ensures student has at least one approved (active or completed) enrollment before accessing learning resources.
 */
async function requireApprovedStudent(req, res, next) {
  try {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }
    if (req.user.role !== ROLES.STUDENT) {
      return next();
    }
    const enrollments = await Enrollment.find({
      student: req.user._id,
      status: { $in: ['active', 'completed'] },
    }).lean();

    if (!enrollments.length) {
      return next(
        new AppError(
          'Your admission has not been approved yet. You will gain full student portal access after administrative approval.',
          403,
          'ADMISSION_PENDING'
        )
      );
    }

    req.studentEnrollments = enrollments;
    req.studentCohortIds = enrollments.map((e) => String(e.cohort));
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Helper to assert an instructor is assigned to a specific cohort.
 */
async function assertInstructorCohortAccess(user, cohortId) {
  if (user.role === ROLES.SUPER_ADMIN || user.role === ROLES.ADMIN) {
    return true;
  }
  if (user.role !== ROLES.INSTRUCTOR) {
    throw new AppError('Access denied.', 403);
  }
  const cohort = await Cohort.findOne({ _id: cohortId, instructors: user._id }).lean();
  if (!cohort) {
    throw new AppError('You are not assigned to this cohort.', 403, 'COHORT_ACCESS_DENIED');
  }
  return true;
}

module.exports = {
  authenticate,
  verifyFirebaseTokenOnly,
  requireRole,
  requirePermission,
  requireApprovedStudent,
  assertInstructorCohortAccess,
  setTestTokenVerifier,
};
