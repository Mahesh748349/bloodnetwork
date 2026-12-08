const express = require('express');
const router = express.Router();
const {
  submitQuestionnaire,
  getMyQuestionnaires,
  getQuestionnaireByRequest,
  reviewQuestionnaire,
} = require('../controllers/questionnaireController');
const { authenticate, authorize, requireActiveOrganization } = require('../middleware/auth');

router.post('/', authenticate, authorize('donor'), submitQuestionnaire);
router.get('/me', authenticate, authorize('donor'), getMyQuestionnaires);
router.get('/request/:requestId', authenticate, authorize('hospital_staff'), requireActiveOrganization, getQuestionnaireByRequest);
router.patch('/:id/review', authenticate, authorize('hospital_staff'), requireActiveOrganization, reviewQuestionnaire);

module.exports = router;

