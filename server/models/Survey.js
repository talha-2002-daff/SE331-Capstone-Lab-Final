const mongoose = require('mongoose');

const surveySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    status: { type: String, enum: ['draft', 'published', 'closed'], default: 'draft' },
    closes_at: { type: Date },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
  },
  { timestamps: true }
);

surveySchema.index({ owner: 1, title: 1 }, { unique: true });
surveySchema.index({ status: 1 });

module.exports = mongoose.model('Survey', surveySchema);
