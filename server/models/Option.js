const mongoose = require('mongoose');

const optionSchema = new mongoose.Schema(
  {
    question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
    text: { type: String, required: true, trim: true, maxlength: 200 }
  },
  { timestamps: true }
);

optionSchema.index({ question: 1, text: 1 }, { unique: true });

module.exports = mongoose.model('Option', optionSchema);
