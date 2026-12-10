const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema(
  {
    survey: { type: mongoose.Schema.Types.ObjectId, ref: 'Survey', required: true },
    text: { type: String, required: true, trim: true, maxlength: 300 },
    type: { type: String, enum: ['single_choice', 'multiple_choice', 'text'], required: true },
    position: { type: Number, required: true, min: 1 }
  },
  { timestamps: true }
);

questionSchema.index({ survey: 1, position: 1 }, { unique: true });

module.exports = mongoose.model('Question', questionSchema);
