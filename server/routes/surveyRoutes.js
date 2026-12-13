const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const {
  createSurvey,
  updateSurvey,
  addQuestion,
  updateQuestion,
  deleteQuestion,
  publishSurvey,
  closeSurvey,
  listSurveys,
  getSurveyById
} = require('../controllers/surveyController');

// All survey routes require a logged-in user
router.use(authenticate);

// [FR4] View published/closed surveys (and own drafts)
router.get('/', listSurveys);
router.get('/:id', getSurveyById);

// [FR3] Create survey, edit survey, and add/edit/delete questions
router.post('/', createSurvey);
router.put('/:id', updateSurvey);
router.post('/:id/questions', addQuestion);
router.put('/:id/questions/:questionId', updateQuestion);
router.delete('/:id/questions/:questionId', deleteQuestion);

// [FR4] Publish a survey (min 1 question) and close a survey
router.patch('/:id/publish', publishSurvey);
router.patch('/:id/close', closeSurvey);

module.exports = router;
