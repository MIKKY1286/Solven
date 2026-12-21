const router = require('express').Router();
const ctrl = require('../controllers/applicationController');
const { authenticate, requirePermission } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const { applicationSchema } = require('../validators/schemas');

router.use(authenticate);

router.post('/', validate(applicationSchema), ctrl.createApplication);
router.get('/me', ctrl.getMyApplications);

router.get('/', requirePermission('manage_applications'), ctrl.listApplications);
router.post('/:id/notes', requirePermission('manage_applications'), ctrl.addInternalNote);
router.patch('/:id/under-review', requirePermission('manage_applications'), ctrl.markUnderReview);
router.post('/:id/approve', requirePermission('manage_applications'), ctrl.approveApplication);
router.post('/:id/reject', requirePermission('manage_applications'), ctrl.rejectApplication);

module.exports = router;
