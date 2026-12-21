const mongoose = require('mongoose');

const lessonSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    durationMinutes: { type: Number, default: 45 },
    summary: { type: String, default: '' },
  },
  { _id: true }
);

const learningModuleSchema = new mongoose.Schema(
  {
    programme: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Programme',
      required: true,
      index: true,
    },
    order: {
      type: Number,
      required: true,
      min: 1,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    summary: {
      type: String,
      trim: true,
      default: '',
    },
    objectives: {
      type: [String],
      default: [],
    },
    lessons: [lessonSchema],
    published: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

learningModuleSchema.index({ programme: 1, order: 1 });

module.exports = mongoose.model('LearningModule', learningModuleSchema);
