const router = require('express').Router();
const ctrl = require('../controllers/attendanceController');
const {
  authenticate,
  requireRole,
  requireApprovedStudent,
} = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const { attendanceMarkSchema } = require('../validators/schemas');
const { ROLES } = require('../utils/constants');

router.use(authenticate);

router.get('/me', requireRole(ROLES.STUDENT), requireApprovedStudent, ctrl.getMyAttendance);
router.get(
  '/session/:sessionId',
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.INSTRUCTOR),
  ctrl.getSessionAttendance
);
router.post(
  '/mark',
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.INSTRUCTOR),
  validate(attendanceMarkSchema),
  ctrl.markSessionAttendance
);
router.get(
  '/',
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.INSTRUCTOR),
  ctrl.listAttendanceRecords
);

module.exports = router;
