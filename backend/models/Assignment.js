const mongoose = require('mongoose');

const attachmentSchema = new mongoose.Schema(
  {
    fileName: { type: String, required: true },
    fileUrl: { type: String, required: true },
    cloudinaryPublicId: { type: String, default: '' },
    fileSize: { type: Number, default: 0 },
  },
  { _id: false }
);

const assignmentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    instructions: {
      type: String,
      required: true,
      trim: true,
    },
    cohort: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Cohort',
      required: true,
      index: true,
    },
    programme: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Programme',
      required: true,
    },
    module: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LearningModule',
      default: null,
    },
    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    dueDate: {
      type: Date,
      required: true,
      index: true,
    },
    maxScore: {
      type: Number,
      default: 100,
      min: 1,
    },
    submissionTypes: {
      type: [String],
      enum: ['file', 'link'],
      default: ['file', 'link'],
    },
    submissionRequirements: {
      type: String,
      default: '',
    },
    allowResubmission: {
      type: Boolean,
      default: true,
    },
    attachments: [attachmentSchema],
    published: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

assignmentSchema.index({ cohort: 1, dueDate: 1 });

module.exports = mongoose.model('Assignment', assignmentSchema);
