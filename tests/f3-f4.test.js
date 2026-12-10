const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { Survey, Question, Option, Response } = require('../models');
const controller = require('../controllers/surveyController');

function mockRes() {
  const res = { statusCode: 200, body: null };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (data) => {
    res.body = data;
    return res;
  };
  return res;
}

const ownerId = new mongoose.Types.ObjectId();
const otherId = new mongoose.Types.ObjectId();
const futureDate = new Date(Date.now() + 86400000).toISOString();
const pastDate = new Date(Date.now() - 86400000).toISOString();

test('F4: getEffectiveStatus computes closed when closes_at has passed', () => {
  assert.equal(controller.getEffectiveStatus({ status: 'draft', closes_at: pastDate }), 'draft');
  assert.equal(controller.getEffectiveStatus({ status: 'published', closes_at: pastDate }), 'closed');
  assert.equal(controller.getEffectiveStatus({ status: 'published', closes_at: futureDate }), 'published');
  assert.equal(controller.getEffectiveStatus({ status: 'closed', closes_at: futureDate }), 'closed');
});

test('F3: createSurvey rejects past close date', async () => {
  const req = { user: { _id: ownerId }, body: { title: 'Test Survey', closes_at: pastDate } };
  const res = mockRes();
  await controller.createSurvey(req, res);
  assert.equal(res.statusCode, 400);
  assert.match(res.body.error, /future/);
});

test('F3: createSurvey rejects single_choice with < 2 or > 5 options', async () => {
  const req1 = {
    user: { _id: ownerId },
    body: {
      title: 'Test Survey',
      closes_at: futureDate,
      questions: [{ text: 'Q1', type: 'single_choice', options: ['Only 1'] }]
    }
  };
  const res1 = mockRes();
  await controller.createSurvey(req1, res1);
  assert.equal(res1.statusCode, 400);

  const req2 = {
    user: { _id: ownerId },
    body: {
      title: 'Test Survey',
      closes_at: futureDate,
      questions: [{ text: 'Q1', type: 'single_choice', options: ['1', '2', '3', '4', '5', '6'] }]
    }
  };
  const res2 = mockRes();
  await controller.createSurvey(req2, res2);
  assert.equal(res2.statusCode, 400);
});

test('F3: only owner can edit survey or add questions', async () => {
  const origFindById = Survey.findById;
  Survey.findById = async () => ({
    _id: new mongoose.Types.ObjectId(),
    owner: ownerId,
    status: 'draft',
    closes_at: futureDate
  });

  try {
    const req = {
      params: { id: new mongoose.Types.ObjectId().toString() },
      user: { _id: otherId },
      body: { title: 'Hacked' }
    };
    const res = mockRes();
    await controller.updateSurvey(req, res);
    assert.equal(res.statusCode, 403);

    const qReq = {
      params: { id: new mongoose.Types.ObjectId().toString() },
      user: { _id: otherId },
      body: { text: 'Q1', type: 'text' }
    };
    const qRes = mockRes();
    await controller.addQuestion(qReq, qRes);
    assert.equal(qRes.statusCode, 403);
  } finally {
    Survey.findById = origFindById;
  }
});

test('F3: questions cannot be edited once a response exists', async () => {
  const origFindById = Survey.findById;
  const origExists = Response.exists;
  Survey.findById = async () => ({
    _id: new mongoose.Types.ObjectId(),
    owner: ownerId,
    status: 'published',
    closes_at: futureDate
  });
  Response.exists = async () => true;

  try {
    const req = {
      params: { id: new mongoose.Types.ObjectId().toString(), questionId: new mongoose.Types.ObjectId().toString() },
      user: { _id: ownerId },
      body: { text: 'Updated Q', type: 'text' }
    };
    const res = mockRes();
    await controller.updateQuestion(req, res);
    assert.equal(res.statusCode, 400);
    assert.match(res.body.error, /response exists/);
  } finally {
    Survey.findById = origFindById;
    Response.exists = origExists;
  }
});

test('F4: cannot publish survey with 0 questions', async () => {
  const origFindById = Survey.findById;
  const origCount = Question.countDocuments;
  Survey.findById = async () => ({
    _id: new mongoose.Types.ObjectId(),
    owner: ownerId,
    status: 'draft',
    closes_at: futureDate
  });
  Question.countDocuments = async () => 0;

  try {
    const req = {
      params: { id: new mongoose.Types.ObjectId().toString() },
      user: { _id: ownerId }
    };
    const res = mockRes();
    await controller.publishSurvey(req, res);
    assert.equal(res.statusCode, 400);
    assert.match(res.body.error, /at least 1 question/);
  } finally {
    Survey.findById = origFindById;
    Question.countDocuments = origCount;
  }
});

test('F4: draft survey is hidden from non-owners in getSurveyById', async () => {
  const origFindById = Survey.findById;
  Survey.findById = () => ({
    populate: async () => ({
      _id: new mongoose.Types.ObjectId(),
      owner: { _id: ownerId, name: 'Owner' },
      status: 'draft',
      closes_at: futureDate
    })
  });

  try {
    const req = {
      params: { id: new mongoose.Types.ObjectId().toString() },
      user: { _id: otherId }
    };
    const res = mockRes();
    await controller.getSurveyById(req, res);
    assert.equal(res.statusCode, 403);
  } finally {
    Survey.findById = origFindById;
  }
});
