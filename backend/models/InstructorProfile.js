const mongoose = require('mongoose');

const instructorProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    professionalTitle: {
      type: String,
      required: true,
      trim: true,
    },
    bio: {
      type: String,
      required: true,
      trim: true,
    },
    expertise: {
      type: [String],
      default: [],
    },
    yearsExperience: {
      type: Number,
      default: 3,
      min: 0,
    },
    avatarUrl: {
      type: String,
      default: '',
    },
    linkedinUrl: {
      type: String,
      default: '',
    },
    githubUrl: {
      type: String,
      default: '',
    },
    portfolioUrl: {
      type: String,
      default: '',
    },
    canManageAttendance: {
      type: Boolean,
      default: true,
    },
    canPublishAnnouncements: {
      type: Boolean,
      default: true,
    },
    published: {
      type: Boolean,
      default: false,
      index: true,
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('InstructorProfile', instructorProfileSchema);
