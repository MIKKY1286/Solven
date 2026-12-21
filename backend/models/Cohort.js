const mongoose = require('mongoose');

const cohortSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    programme: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Programme',
      required: true,
      index: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    registrationDeadline: {
      type: Date,
      required: true,
    },
    capacity: {
      type: Number,
      required: true,
      min: 1,
      default: 40,
    },
    enrolledCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    feeOverride: {
      type: Number,
      min: 0,
      default: null,
    },
    depositOverride: {
      type: Number,
      min: 0,
      default: null,
    },
    scheduleSummary: {
      type: String,
      default: 'Tue & Thu • 7:00 PM WAT (Live via Google Meet)',
    },
    instructors: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    status: {
      type: String,
      enum: ['upcoming', 'active', 'completed', 'archived'],
      default: 'upcoming',
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

cohortSchema.index({ programme: 1, status: 1 });
cohortSchema.index({ instructors: 1 });

cohortSchema.virtual('availableSlots').get(function () {
  return Math.max(0, this.capacity - this.enrolledCount);
});

cohortSchema.set('toJSON', { virtuals: true });
cohortSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Cohort', cohortSchema);
