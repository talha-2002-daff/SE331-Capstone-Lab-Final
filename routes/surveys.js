const express = require('express');
const router = express.Router();
const stubAuth = require('../middleware/auth');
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

// All survey routes require a logged-in user (stubbed for now)
router.use(stubAuth);

// F4: List & view surveys
router.get('/', listSurveys);
router.get('/:id', getSurveyById);

// F3: Create & edit survey and questions
router.post('/', createSurvey);
router.put('/:id', updateSurvey);
router.post('/:id/questions', addQuestion);
router.put('/:id/questions/:questionId', updateQuestion);
router.delete('/:id/questions/:questionId', deleteQuestion);

// F4: Publish & close
router.patch('/:id/publish', publishSurvey);
router.patch('/:id/close', closeSurvey);

module.exports = router;
