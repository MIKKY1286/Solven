const router = require('express').Router();
const ctrl = require('../controllers/instructorController');
const { authenticate, requireRole, requirePermission } = require('../middleware/authMiddleware');
const { ROLES } = require('../utils/constants');

router.use(authenticate);

router.get('/me/overview', requireRole(ROLES.INSTRUCTOR), ctrl.getInstructorOverview);
router.get('/', requirePermission('manage_instructors'), ctrl.listInstructors);
router.post('/', requirePermission('manage_instructors'), ctrl.createInstructor);
router.patch('/:id', requirePermission('manage_instructors'), ctrl.updateInstructor);

module.exports = router;
