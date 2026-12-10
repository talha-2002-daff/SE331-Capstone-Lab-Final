const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema(
  {
    response: { type: mongoose.Schema.Types.ObjectId, ref: 'Response', required: true },
    question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
    option: { type: mongoose.Schema.Types.ObjectId, ref: 'Option', default: null },
    text_answer: { type: String, trim: true, maxlength: 2000, default: null }
  },
  { timestamps: true }
);

answerSchema.index({ response: 1, question: 1, option: 1 }, { unique: true });

module.exports = mongoose.model('Answer', answerSchema);
