const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['admin', 'user'], default: 'user' }
  },
  { timestamps: true }
);

const surveySchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    status: { type: String, enum: ['draft', 'published', 'closed'], default: 'draft' },
    closes_at: { type: Date, required: true }
  },
  { timestamps: true }
);

const questionSchema = new mongoose.Schema(
  {
    survey: { type: mongoose.Schema.Types.ObjectId, ref: 'Survey', required: true },
    text: { type: String, required: true, trim: true },
    type: { type: String, enum: ['single_choice', 'multiple_choice', 'text'], required: true },
    position: { type: Number, required: true }
  },
  { timestamps: true }
);

const optionSchema = new mongoose.Schema(
  {
    question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
    text: { type: String, required: true, trim: true }
  },
  { timestamps: true }
);

const responseSchema = new mongoose.Schema(
  {
    survey: { type: mongoose.Schema.Types.ObjectId, ref: 'Survey', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    submitted_at: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

const answerSchema = new mongoose.Schema(
  {
    response: { type: mongoose.Schema.Types.ObjectId, ref: 'Response', required: true },
    question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
    option: { type: mongoose.Schema.Types.ObjectId, ref: 'Option', default: null },
    text_answer: { type: String, default: null }
  },
  { timestamps: true }
);

const User = mongoose.model('User', userSchema);
const Survey = mongoose.model('Survey', surveySchema);
const Question = mongoose.model('Question', questionSchema);
const Option = mongoose.model('Option', optionSchema);
const Response = mongoose.model('Response', responseSchema);
const Answer = mongoose.model('Answer', answerSchema);

module.exports = { User, Survey, Question, Option, Response, Answer };
