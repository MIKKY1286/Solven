const router = require('express').Router();
const ctrl = require('../controllers/assignmentController');
const {
  authenticate,
  requireRole,
  requireApprovedStudent,
} = require('../middleware/authMiddleware');
const { uploadMaterialFile } = require('../middleware/uploadMiddleware');
const { ROLES } = require('../utils/constants');

router.use(authenticate);

router.get('/', requireApprovedStudent, ctrl.listAssignments);
router.post(
  '/',
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.INSTRUCTOR),
  uploadMaterialFile.single('attachment'),
  ctrl.createAssignment
);
router.patch(
  '/:id',
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.INSTRUCTOR),
  ctrl.updateAssignment
);
router.delete(
  '/:id',
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.INSTRUCTOR),
  ctrl.deleteAssignment
);

module.exports = router;
