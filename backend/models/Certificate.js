const mongoose = require('mongoose');

const certificateSchema = new mongoose.Schema(
  {
    certificateId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      index: true,
    },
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
    },
    cohort: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Cohort',
      required: true,
    },
    enrollment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Enrollment',
      required: true,
    },
    studentName: {
      type: String,
      required: true,
      trim: true,
    },
    programmeName: {
      type: String,
      required: true,
      trim: true,
    },
    cohortName: {
      type: String,
      default: '',
    },
    completionDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    issuedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    verificationUrl: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'revoked'],
      default: 'active',
      index: true,
    },
    revokedReason: {
      type: String,
      default: '',
    },
    metricsSnapshot: {
      attendanceRate: { type: Number, default: 0 },
      progressPercentage: { type: Number, default: 0 },
      averageGrade: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

certificateSchema.index({ student: 1, enrollment: 1 }, { unique: true });

module.exports = mongoose.model('Certificate', certificateSchema);
