const router = require('express').Router();
const ctrl = require('../controllers/notificationController');
const { authenticate } = require('../middleware/authMiddleware');

router.use(authenticate);

// Web Push (PWA lock-screen / background notifications)
router.get('/push/vapid-public-key', ctrl.getVapidPublicKey);
router.post('/push/subscribe', ctrl.subscribePush);
router.post('/push/unsubscribe', ctrl.unsubscribePush);
router.post('/push/test', ctrl.sendTestPush);

// In-app notifications
router.get('/', ctrl.listMyNotifications);
router.patch('/read-all', ctrl.markAllAsRead);
router.patch('/:id/read', ctrl.markAsRead);
router.delete('/:id', ctrl.deleteNotification);

module.exports = router;
