const router = require('express').Router();
const ctrl = require('../controllers/enrollmentController');
const {
  authenticate,
  requireApprovedStudent,
  requirePermission,
} = require('../middleware/authMiddleware');

router.use(authenticate);

router.get('/me', requireApprovedStudent, ctrl.getMyEnrollments);
router.get('/me/overview', requireApprovedStudent, ctrl.getStudentOverview);
router.patch('/:id/progress', requireApprovedStudent, ctrl.toggleModuleProgress);
router.get('/', requirePermission('manage_students'), ctrl.listAllEnrollments);

module.exports = router;
