const router = require('express').Router();
const ctrl = require('../controllers/settingController');
const { authenticate, requireRole, requirePermission } = require('../middleware/authMiddleware');
const { ROLES } = require('../utils/constants');

router.use(authenticate);

router.get('/', requirePermission('manage_settings'), ctrl.getSettings);
router.patch('/', requireRole(ROLES.SUPER_ADMIN), ctrl.updateSettings);

router.post('/testimonials', requirePermission('manage_settings'), ctrl.addTestimonial);
router.patch('/testimonials/:testimonialId', requirePermission('manage_settings'), ctrl.updateTestimonial);
router.delete('/testimonials/:testimonialId', requirePermission('manage_settings'), ctrl.deleteTestimonial);

router.post('/faqs', requirePermission('manage_settings'), ctrl.addFaq);
router.delete('/faqs/:faqId', requirePermission('manage_settings'), ctrl.deleteFaq);

router.get('/audit-logs', requireRole(ROLES.SUPER_ADMIN), ctrl.listAuditLogs);
router.get('/inquiries', requirePermission('manage_applications'), ctrl.listInquiries);
router.post('/test-email', requireRole(ROLES.SUPER_ADMIN), ctrl.sendTestEmail);
router.post('/test-paystack', requireRole(ROLES.SUPER_ADMIN), ctrl.testPaystackConnection);

module.exports = router;
