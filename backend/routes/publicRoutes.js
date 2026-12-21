const router = require('express').Router();
const ctrl = require('../controllers/publicController');
const { validate } = require('../middleware/validateMiddleware');
const { contactSchema } = require('../validators/schemas');

router.get('/home', ctrl.getHomeData);
router.get('/programmes/:slug', ctrl.getProgrammeBySlug);
router.get('/cohorts', ctrl.getOpenCohorts);
router.post('/contact', validate(contactSchema), ctrl.submitContactInquiry);

module.exports = router;
