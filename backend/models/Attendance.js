const mongoose = require('mongoose');
const { ATTENDANCE_STATUSES } = require('../utils/constants');

const attendanceSchema = new mongoose.Schema(
  {
    classSession: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClassSession',
      required: true,
      index: true,
    },
    cohort: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Cohort',
      required: true,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    markedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(ATTENDANCE_STATUSES),
      required: true,
    },
    remarks: {
      type: String,
      trim: true,
      default: '',
    },
    markedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Prevent duplicate attendance records for the same student and class session
attendanceSchema.index({ classSession: 1, student: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);
