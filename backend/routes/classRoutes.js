const router = require('express').Router();
const ctrl = require('../controllers/classController');
const {
  authenticate,
  requireRole,
  requireApprovedStudent,
} = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const { classSessionSchema } = require('../validators/schemas');
const { ROLES } = require('../utils/constants');

router.use(authenticate);

router.get('/', requireApprovedStudent, ctrl.listClassSessions);
router.post(
  '/',
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.INSTRUCTOR),
  validate(classSessionSchema),
  ctrl.createClassSession
);
router.patch(
  '/:id',
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.INSTRUCTOR),
  ctrl.updateClassSession
);
router.delete(
  '/:id',
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.INSTRUCTOR),
  ctrl.deleteClassSession
);

module.exports = router;
