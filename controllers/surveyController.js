const mongoose = require('mongoose');
const { Survey, Question, Option, Response } = require('../models');

// --- Helper functions ---

// Computed status: a published survey is 'closed' once closes_at has passed
function getEffectiveStatus(survey) {
  if (survey.status === 'closed') return 'closed';
  if (survey.status === 'published' && new Date(survey.closes_at) <= new Date()) {
    return 'closed';
  }
  return survey.status;
}

function isOwner(survey, userId) {
  return survey.owner.toString() === userId.toString();
}

function isFutureDate(value) {
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date > new Date();
}

function validateQuestionInput({ text, type, options }) {
  if (!text || typeof text !== 'string' || !text.trim()) {
    return 'Question text is required';
  }
  if (!['single_choice', 'text'].includes(type)) {
    return 'Question type must be "single_choice" or "text"';
  }
  if (type === 'single_choice') {
    if (!Array.isArray(options) || options.length < 2 || options.length > 5) {
      return 'Single Choice questions must have between 2 and 5 options';
    }
    const hasEmpty = options.some((opt) => typeof opt !== 'string' || !opt.trim());
    if (hasEmpty) {
      return 'All options must be non-empty strings';
    }
  }
  return null;
}

async function formatSurveyWithQuestions(survey) {
  const questions = await Question.find({ survey: survey._id }).sort({ position: 1 }).lean();
  const questionIds = questions.map((q) => q._id);
  const options = await Option.find({ question: { $in: questionIds } }).lean();

  const optionsByQuestion = {};
  for (const opt of options) {
    const qId = opt.question.toString();
    if (!optionsByQuestion[qId]) optionsByQuestion[qId] = [];
    optionsByQuestion[qId].push(opt);
  }

  const effectiveStatus = getEffectiveStatus(survey);
  return {
    ...survey.toObject(),
    status: effectiveStatus,
    accepts_responses: effectiveStatus === 'published',
    questions: questions.map((q) => ({
      ...q,
      options: optionsByQuestion[q._id.toString()] || []
    }))
  };
}

// --- F3: Create Survey & Questions ---

// POST /api/surveys
async function createSurvey(req, res) {
  try {
    const { title, closes_at, questions } = req.body;

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ error: 'Survey title is required' });
    }
    if (!closes_at || !isFutureDate(closes_at)) {
      return res.status(400).json({ error: 'closes_at must be a valid date in the future' });
    }

    if (questions !== undefined) {
      if (!Array.isArray(questions)) {
        return res.status(400).json({ error: 'questions must be an array' });
      }
      for (const q of questions) {
        const errMsg = validateQuestionInput(q);
        if (errMsg) return res.status(400).json({ error: errMsg });
      }
    }

    const survey = await Survey.create({
      owner: req.user._id,
      title: title.trim(),
      status: 'draft',
      closes_at: new Date(closes_at)
    });

    if (Array.isArray(questions)) {
      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        const question = await Question.create({
          survey: survey._id,
          text: q.text.trim(),
          type: q.type,
          position: q.position || i + 1
        });
        if (q.type === 'single_choice') {
          await Option.insertMany(
            q.options.map((opt) => ({ question: question._id, text: opt.trim() }))
          );
        }
      }
    }

    const result = await formatSurveyWithQuestions(survey);
    return res.status(201).json(result);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// PUT /api/surveys/:id
async function updateSurvey(req, res) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid survey ID' });
    }
    const survey = await Survey.findById(req.params.id);
    if (!survey) return res.status(404).json({ error: 'Survey not found' });

    if (!isOwner(survey, req.user._id)) {
      return res.status(403).json({ error: 'Forbidden: only the owner can edit this survey' });
    }

    const { title, closes_at } = req.body;
    if (title !== undefined) {
      if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({ error: 'Survey title cannot be empty' });
      }
      survey.title = title.trim();
    }
    if (closes_at !== undefined) {
      if (!isFutureDate(closes_at)) {
        return res.status(400).json({ error: 'closes_at must be a valid date in the future' });
      }
      survey.closes_at = new Date(closes_at);
    }

    await survey.save();
    const result = await formatSurveyWithQuestions(survey);
    return res.json(result);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// POST /api/surveys/:id/questions
async function addQuestion(req, res) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid survey ID' });
    }
    const survey = await Survey.findById(req.params.id);
    if (!survey) return res.status(404).json({ error: 'Survey not found' });

    if (!isOwner(survey, req.user._id)) {
      return res.status(403).json({ error: 'Forbidden: only the owner can add questions' });
    }

    const hasResponse = await Response.exists({ survey: survey._id });
    if (hasResponse) {
      return res.status(400).json({ error: 'Questions cannot be edited once a response exists' });
    }

    const errMsg = validateQuestionInput(req.body);
    if (errMsg) return res.status(400).json({ error: errMsg });

    const lastQuestion = await Question.findOne({ survey: survey._id }).sort({ position: -1 });
    const nextPosition = req.body.position || (lastQuestion ? lastQuestion.position + 1 : 1);

    const question = await Question.create({
      survey: survey._id,
      text: req.body.text.trim(),
      type: req.body.type,
      position: nextPosition
    });

    let createdOptions = [];
    if (req.body.type === 'single_choice') {
      createdOptions = await Option.insertMany(
        req.body.options.map((opt) => ({ question: question._id, text: opt.trim() }))
      );
    }

    return res.status(201).json({ ...question.toObject(), options: createdOptions });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// PUT /api/surveys/:id/questions/:questionId
async function updateQuestion(req, res) {
  try {
    const { id, questionId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(questionId)) {
      return res.status(400).json({ error: 'Invalid survey or question ID' });
    }

    const survey = await Survey.findById(id);
    if (!survey) return res.status(404).json({ error: 'Survey not found' });

    if (!isOwner(survey, req.user._id)) {
      return res.status(403).json({ error: 'Forbidden: only the owner can edit questions' });
    }

    const hasResponse = await Response.exists({ survey: survey._id });
    if (hasResponse) {
      return res.status(400).json({ error: 'Questions cannot be edited once a response exists' });
    }

    const question = await Question.findOne({ _id: questionId, survey: survey._id });
    if (!question) return res.status(404).json({ error: 'Question not found' });

    const errMsg = validateQuestionInput(req.body);
    if (errMsg) return res.status(400).json({ error: errMsg });

    question.text = req.body.text.trim();
    question.type = req.body.type;
    if (req.body.position !== undefined) {
      question.position = req.body.position;
    }
    await question.save();

    await Option.deleteMany({ question: question._id });
    let createdOptions = [];
    if (req.body.type === 'single_choice') {
      createdOptions = await Option.insertMany(
        req.body.options.map((opt) => ({ question: question._id, text: opt.trim() }))
      );
    }

    return res.json({ ...question.toObject(), options: createdOptions });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// DELETE /api/surveys/:id/questions/:questionId
async function deleteQuestion(req, res) {
  try {
    const { id, questionId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(questionId)) {
      return res.status(400).json({ error: 'Invalid survey or question ID' });
    }

    const survey = await Survey.findById(id);
    if (!survey) return res.status(404).json({ error: 'Survey not found' });

    if (!isOwner(survey, req.user._id)) {
      return res.status(403).json({ error: 'Forbidden: only the owner can delete questions' });
    }

    const hasResponse = await Response.exists({ survey: survey._id });
    if (hasResponse) {
      return res.status(400).json({ error: 'Questions cannot be edited once a response exists' });
    }

    const question = await Question.findOneAndDelete({ _id: questionId, survey: survey._id });
    if (!question) return res.status(404).json({ error: 'Question not found' });

    await Option.deleteMany({ question: question._id });
    return res.json({ message: 'Question deleted' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// --- F4: Publish and Close ---

// PATCH /api/surveys/:id/publish
async function publishSurvey(req, res) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid survey ID' });
    }
    const survey = await Survey.findById(req.params.id);
    if (!survey) return res.status(404).json({ error: 'Survey not found' });

    if (!isOwner(survey, req.user._id)) {
      return res.status(403).json({ error: 'Forbidden: only the owner can publish this survey' });
    }

    if (survey.status !== 'draft') {
      return res.status(400).json({ error: `Cannot publish a survey that is already ${survey.status}` });
    }

    if (!isFutureDate(survey.closes_at)) {
      return res.status(400).json({ error: 'Cannot publish a survey whose close date has already passed' });
    }

    const questionCount = await Question.countDocuments({ survey: survey._id });
    if (questionCount < 1) {
      return res.status(400).json({ error: 'Survey needs at least 1 question to publish' });
    }

    survey.status = 'published';
    await survey.save();

    const result = await formatSurveyWithQuestions(survey);
    return res.json(result);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// PATCH /api/surveys/:id/close
async function closeSurvey(req, res) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid survey ID' });
    }
    const survey = await Survey.findById(req.params.id);
    if (!survey) return res.status(404).json({ error: 'Survey not found' });

    if (!isOwner(survey, req.user._id)) {
      return res.status(403).json({ error: 'Forbidden: only the owner can close this survey' });
    }

    survey.status = 'closed';
    await survey.save();

    const result = await formatSurveyWithQuestions(survey);
    return res.json(result);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// GET /api/surveys
async function listSurveys(req, res) {
  try {
    // Published/closed surveys are visible to all logged-in users; drafts only to their owner
    const surveys = await Survey.find({
      $or: [{ status: { $in: ['published', 'closed'] } }, { owner: req.user._id }]
    })
      .populate('owner', 'name email')
      .sort({ createdAt: -1 });

    const formatted = surveys.map((s) => {
      const effectiveStatus = getEffectiveStatus(s);
      return {
        ...s.toObject(),
        status: effectiveStatus,
        accepts_responses: effectiveStatus === 'published'
      };
    });

    return res.json(formatted);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// GET /api/surveys/:id
async function getSurveyById(req, res) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid survey ID' });
    }
    const survey = await Survey.findById(req.params.id).populate('owner', 'name email');
    if (!survey) return res.status(404).json({ error: 'Survey not found' });

    if (survey.status === 'draft' && survey.owner._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Forbidden: draft surveys are only visible to the owner' });
    }

    const result = await formatSurveyWithQuestions(survey);
    return res.json(result);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

module.exports = {
  getEffectiveStatus,
  createSurvey,
  updateSurvey,
  addQuestion,
  updateQuestion,
  deleteQuestion,
  publishSurvey,
  closeSurvey,
  listSurveys,
  getSurveyById
};
