const router = require('express').Router();
const ctrl = require('../controllers/announcementController');
const {
  authenticate,
  requireRole,
  requireApprovedStudent,
} = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const { announcementSchema } = require('../validators/schemas');
const { ROLES } = require('../utils/constants');

router.use(authenticate);

router.get('/', requireApprovedStudent, ctrl.listAnnouncements);
router.post(
  '/',
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.INSTRUCTOR),
  validate(announcementSchema),
  ctrl.createAnnouncement
);
router.delete(
  '/:id',
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.INSTRUCTOR),
  ctrl.deleteAnnouncement
);

module.exports = router;
