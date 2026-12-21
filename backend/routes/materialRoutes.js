const router = require('express').Router();
const ctrl = require('../controllers/materialController');
const {
  authenticate,
  requireRole,
  requireApprovedStudent,
} = require('../middleware/authMiddleware');
const { uploadMaterialFile } = require('../middleware/uploadMiddleware');
const { ROLES } = require('../utils/constants');

router.use(authenticate);

router.get('/', requireApprovedStudent, ctrl.listMaterials);
router.post(
  '/',
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.INSTRUCTOR),
  uploadMaterialFile.single('file'),
  ctrl.createMaterial
);
router.delete(
  '/:id',
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.INSTRUCTOR),
  ctrl.deleteMaterial
);

module.exports = router;
