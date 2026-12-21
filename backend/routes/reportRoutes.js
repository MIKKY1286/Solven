const router = require('express').Router();
const ctrl = require('../controllers/reportController');
const { authenticate, requirePermission } = require('../middleware/authMiddleware');

router.use(authenticate);

router.get('/overview', requirePermission('view_reports'), ctrl.getOverviewStats);
router.get('/detailed', requirePermission('view_reports'), ctrl.getDetailedReports);
router.get('/export/:type', requirePermission('view_reports'), ctrl.exportReportCsv);

module.exports = router;
