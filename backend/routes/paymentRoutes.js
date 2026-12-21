const router = require('express').Router();
const ctrl = require('../controllers/paymentController');
const { authenticate, requirePermission } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const { paymentInitSchema } = require('../validators/schemas');

// Paystack server-to-server webhook (signature verified via HMAC SHA-512)
router.post('/webhook', ctrl.handleWebhook);

router.use(authenticate);

router.post('/initialize', validate(paymentInitSchema), ctrl.initializePayment);
router.get('/verify/:reference', ctrl.verifyPayment);
router.get('/me', ctrl.getMyPayments);
router.get('/export/csv', requirePermission('manage_payments'), ctrl.exportPaymentsCsv);
router.get('/:id/receipt', ctrl.getPaymentReceipt);
router.get('/', requirePermission('manage_payments'), ctrl.listPayments);

module.exports = router;
