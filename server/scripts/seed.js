require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const { User, Survey, Question, Option, Response, Answer } = require('../models');

const users = [
  { name: 'Admin User', email: 'admin@surveybuilder.dev', password: 'Admin12345', role: 'admin' },
  { name: 'Alice Rahman', email: 'alice@surveybuilder.dev', password: 'Alice12345', role: 'user' },
  { name: 'Bob Karim', email: 'bob@surveybuilder.dev', password: 'Bob123456', role: 'user' },
  { name: 'Carol Hossain', email: 'carol@surveybuilder.dev', password: 'Carol12345', role: 'user' }
];

const surveys = [
  {
    ownerEmail: 'admin@surveybuilder.dev',
    title: 'Campus Cafeteria Satisfaction',
    status: 'published',
    closes_at: new Date('2027-06-30T23:59:59Z'),
    questions: [
      { text: 'How satisfied are you with the food quality?', type: 'single_choice', options: ['Very satisfied', 'Satisfied', 'Neutral', 'Dissatisfied'] },
      { text: 'Which meals do you usually buy?', type: 'multiple_choice', options: ['Breakfast', 'Lunch', 'Snacks', 'Dinner'] },
      { text: 'Any suggestions for improvement?', type: 'text', options: [] }
    ]
  },
  {
    ownerEmail: 'alice@surveybuilder.dev',
    title: 'Online Learning Experience',
    status: 'published',
    closes_at: new Date('2027-03-31T23:59:59Z'),
    questions: [
      { text: 'Which platform do you use most for classes?', type: 'single_choice', options: ['Google Classroom', 'Moodle', 'Microsoft Teams'] },
      { text: 'How many hours per week do you study online?', type: 'single_choice', options: ['0-5', '6-10', '11-20', 'More than 20'] },
      { text: 'What is the biggest challenge of online learning?', type: 'text', options: [] }
    ]
  },
  {
    ownerEmail: 'bob@surveybuilder.dev',
    title: 'Tech Club Event Preferences',
    status: 'draft',
    closes_at: new Date('2027-01-31T23:59:59Z'),
    questions: [
      { text: 'Which event types interest you?', type: 'multiple_choice', options: ['Hackathon', 'Workshop', 'Seminar', 'Coding contest'] },
      { text: 'Preferred day for events?', type: 'single_choice', options: ['Weekday', 'Weekend'] }
    ]
  },
  {
    ownerEmail: 'admin@surveybuilder.dev',
    title: 'Library Hours Feedback',
    status: 'closed',
    closes_at: new Date('2026-11-30T23:59:59Z'),
    questions: [
      { text: 'Are the current library hours convenient?', type: 'single_choice', options: ['Yes', 'No'] }
    ]
  }
];

const sampleResponses = [
  {
    userEmail: 'bob@surveybuilder.dev',
    surveyTitle: 'Campus Cafeteria Satisfaction',
    answers: [
      { position: 1, options: ['Satisfied'] },
      { position: 2, options: ['Lunch', 'Snacks'] },
      { position: 3, text: 'Please add more vegetarian options.' }
    ]
  },
  {
    userEmail: 'carol@surveybuilder.dev',
    surveyTitle: 'Library Hours Feedback',
    answers: [{ position: 1, options: ['No'] }]
  }
];

function upsert(Model, filter, update) {
  return Model.findOneAndUpdate(filter, update, { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true });
}

async function seedUsers() {
  const result = {};
  for (const u of users) {
    let user = await User.findOne({ email: u.email }).select('+password');
    if (!user) {
      const hash = await bcrypt.hash(u.password, 10);
      user = await User.create({ name: u.name, email: u.email, password: hash, role: u.role });
    } else {
      const update = { name: u.name, role: u.role };
      const passwordMatches = await bcrypt.compare(u.password, user.password);
      if (!passwordMatches) {
        update.password = await bcrypt.hash(u.password, 10);
        update.$inc = { tokenVersion: 1 };
      }
      user = await User.findByIdAndUpdate(user._id, update, { returnDocument: 'after', runValidators: true });
    }
    result[u.email] = user;
  }
  return result;
}

async function seedSurveys(userMap) {
  const result = {};
  for (const s of surveys) {
    const owner = userMap[s.ownerEmail];
    const survey = await upsert(
      Survey,
      { owner: owner._id, title: s.title },
      { $set: { status: s.status, closes_at: s.closes_at } }
    );
    const questions = {};
    for (let i = 0; i < s.questions.length; i++) {
      const q = s.questions[i];
      const question = await upsert(
        Question,
        { survey: survey._id, position: i + 1 },
        { $set: { text: q.text, type: q.type } }
      );
      const options = {};
      for (const text of q.options) {
        const option = await upsert(Option, { question: question._id, text }, { $set: { text } });
        options[text] = option;
      }
      questions[i + 1] = { doc: question, options };
    }
    result[s.title] = { doc: survey, questions };
  }
  return result;
}

async function seedResponses(userMap, surveyMap) {
  for (const r of sampleResponses) {
    const survey = surveyMap[r.surveyTitle];
    const user = userMap[r.userEmail];
    const response = await upsert(
      Response,
      { survey: survey.doc._id, user: user._id },
      { $setOnInsert: { submitted_at: new Date() } }
    );
    for (const a of r.answers) {
      const question = survey.questions[a.position];
      if (a.text) {
        await upsert(
          Answer,
          { response: response._id, question: question.doc._id, option: null },
          { $set: { text_answer: a.text } }
        );
        continue;
      }
      for (const optionText of a.options) {
        await upsert(
          Answer,
          { response: response._id, question: question.doc._id, option: question.options[optionText]._id },
          { $set: { text_answer: null } }
        );
      }
    }
  }
}

async function seed() {
  if (process.env.NODE_ENV === 'production') {
    console.error('Seed aborted: do not run the development seed in production.');
    process.exit(1);
  }
  try {
    await connectDB();
    const userMap = await seedUsers();
    const surveyMap = await seedSurveys(userMap);
    await seedResponses(userMap, surveyMap);
    const counts = {
      users: await User.countDocuments(),
      surveys: await Survey.countDocuments(),
      questions: await Question.countDocuments(),
      options: await Option.countDocuments(),
      responses: await Response.countDocuments(),
      answers: await Answer.countDocuments()
    };
    console.log('Seed completed successfully:', counts);
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error.message);
    await mongoose.disconnect();
    process.exit(1);
  }
}

seed();
