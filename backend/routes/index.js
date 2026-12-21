const router = require('express').Router();

router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'SOLVENN API is operational.',
    data: { status: 'ok', timestamp: new Date().toISOString() },
  });
});

router.use('/public', require('./publicRoutes'));
router.use('/auth', require('./authRoutes'));
router.use('/users', require('./userRoutes'));
router.use('/programmes', require('./programmeRoutes'));
router.use('/cohorts', require('./cohortRoutes'));
router.use('/applications', require('./applicationRoutes'));
router.use('/enrollments', require('./enrollmentRoutes'));
router.use('/payments', require('./paymentRoutes'));
router.use('/instructors', require('./instructorRoutes'));
router.use('/classes', require('./classRoutes'));
router.use('/materials', require('./materialRoutes'));
router.use('/assignments', require('./assignmentRoutes'));
router.use('/submissions', require('./submissionRoutes'));
router.use('/attendance', require('./attendanceRoutes'));
router.use('/announcements', require('./announcementRoutes'));
router.use('/notifications', require('./notificationRoutes'));
router.use('/certificates', require('./certificateRoutes'));
router.use('/reports', require('./reportRoutes'));
router.use('/settings', require('./settingRoutes'));

module.exports = router;
