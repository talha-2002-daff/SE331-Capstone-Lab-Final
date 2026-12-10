const mongoose = require('mongoose');

const responseSchema = new mongoose.Schema(
  {
    survey: { type: mongoose.Schema.Types.ObjectId, ref: 'Survey', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    submitted_at: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

responseSchema.index({ survey: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('Response', responseSchema);
