const router = require('express').Router();
const ctrl = require('../controllers/userController');
const { authenticate, requireRole, requirePermission } = require('../middleware/authMiddleware');
const { ROLES } = require('../utils/constants');

router.use(authenticate);

// Student management (Super Admin + permitted Admin)
router.get('/students', requirePermission('manage_students'), ctrl.listStudents);
router.get('/students/:id', requirePermission('manage_students'), ctrl.getStudentDetail);
router.patch('/:id/status', requirePermission('manage_students'), ctrl.updateUserStatus);

// Administrator management (STRICTLY Super Admin ONLY)
router.get('/administrators', requireRole(ROLES.SUPER_ADMIN), ctrl.listAdministrators);
router.post('/administrators', requireRole(ROLES.SUPER_ADMIN), ctrl.createAdministrator);
router.patch('/administrators/:id', requireRole(ROLES.SUPER_ADMIN), ctrl.updateAdministratorPermissions);

module.exports = router;
