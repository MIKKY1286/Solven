const router = require('express').Router();
const ctrl = require('../controllers/submissionController');
const {
  authenticate,
  requireRole,
  requireApprovedStudent,
} = require('../middleware/authMiddleware');
const { uploadSubmissionFile } = require('../middleware/uploadMiddleware');
const { ROLES } = require('../utils/constants');

router.use(authenticate);

router.post(
  '/',
  requireRole(ROLES.STUDENT),
  requireApprovedStudent,
  uploadSubmissionFile.single('file'),
  ctrl.submitAssignment
);
router.get(
  '/',
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.INSTRUCTOR),
  ctrl.listAllSubmissions
);
router.get(
  '/assignment/:assignmentId',
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.INSTRUCTOR),
  ctrl.listSubmissionsForAssignment
);
router.patch(
  '/:id/grade',
  requireRole(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.INSTRUCTOR),
  ctrl.gradeSubmission
);

module.exports = router;
