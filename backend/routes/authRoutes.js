const router = require('express').Router();
const ctrl = require('../controllers/authController');
const { authenticate, verifyFirebaseTokenOnly } = require('../middleware/authMiddleware');
const { uploadAvatarFile } = require('../middleware/uploadMiddleware');

// MongoDB Email & Password Auth
router.post('/register', ctrl.registerLocal);
router.post('/login', ctrl.loginLocal);

// Firebase Google OAuth Exchange (Google Sign-In ONLY)
router.post('/google', verifyFirebaseTokenOnly, ctrl.googleAuth);
router.post('/sync', verifyFirebaseTokenOnly, ctrl.googleAuth);

// Protected session & profile endpoints
router.get('/me', authenticate, ctrl.getMe);
router.patch('/profile', authenticate, ctrl.updateMyProfile);
router.post('/change-password', authenticate, ctrl.changePassword);
router.post('/avatar', authenticate, uploadAvatarFile.single('avatar'), ctrl.uploadAvatar);

module.exports = router;
