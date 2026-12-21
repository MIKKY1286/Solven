const router = require('express').Router();
const ctrl = require('../controllers/programmeController');
const { authenticate, requirePermission } = require('../middleware/authMiddleware');

router.get('/', ctrl.listProgrammes);
router.get('/:id', ctrl.getProgramme);

router.post('/', authenticate, requirePermission('manage_programmes'), ctrl.createProgramme);
router.patch('/:id', authenticate, requirePermission('manage_programmes'), ctrl.updateProgramme);
router.delete('/:id', authenticate, requirePermission('manage_programmes'), ctrl.deleteProgramme);

router.post('/:id/modules', authenticate, requirePermission('manage_programmes'), ctrl.addModule);
router.patch('/:id/modules/:moduleId', authenticate, requirePermission('manage_programmes'), ctrl.updateModule);
router.delete('/:id/modules/:moduleId', authenticate, requirePermission('manage_programmes'), ctrl.deleteModule);

module.exports = router;
