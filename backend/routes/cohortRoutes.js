const router = require('express').Router();
const ctrl = require('../controllers/cohortController');
const { authenticate, requireRole, requirePermission } = require('../middleware/authMiddleware');
const { ROLES } = require('../utils/constants');

router.use(authenticate);

router.get('/', requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.INSTRUCTOR), ctrl.listCohorts);
router.get('/:id', requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.INSTRUCTOR), ctrl.getCohort);
router.post('/', requirePermission('manage_cohorts'), ctrl.createCohort);
router.patch('/:id', requirePermission('manage_cohorts'), ctrl.updateCohort);
router.delete('/:id', requirePermission('manage_cohorts'), ctrl.deleteCohort);

module.exports = router;
