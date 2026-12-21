const router = require('express').Router();
const ctrl = require('../controllers/certificateController');
const {
  authenticate,
  requirePermission,
  requireApprovedStudent,
} = require('../middleware/authMiddleware');

// Public verification & PDF download by Certificate ID
router.get('/verify/:certificateId', ctrl.verifyCertificatePublic);
router.get('/download/:certificateId', ctrl.downloadCertificatePdf);

router.use(authenticate);

router.get('/', requireApprovedStudent, ctrl.listCertificates);
router.get('/eligible', requirePermission('manage_certificates'), ctrl.getEligibleEnrollments);
router.post('/issue', requirePermission('manage_certificates'), ctrl.issueCertificate);
router.patch('/:id/revoke', requirePermission('manage_certificates'), ctrl.revokeCertificate);

module.exports = router;
