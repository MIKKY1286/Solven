const mongoose = require('mongoose');

const enrollmentSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    programme: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Programme',
      required: true,
      index: true,
    },
    cohort: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Cohort',
      required: true,
      index: true,
    },
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'completed', 'suspended', 'withdrawn'],
      default: 'active',
      index: true,
    },
    completedModules: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'LearningModule',
      },
    ],
    completedLessons: {
      type: [String],
      default: [],
    },
    progressPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    enrolledAt: {
      type: Date,
      default: Date.now,
    },
    completedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

// Prevent duplicate enrolments in the same cohort
enrollmentSchema.index({ student: 1, cohort: 1 }, { unique: true });

module.exports = mongoose.model('Enrollment', enrollmentSchema);
