const mongoose = require('mongoose');

const programmeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    tagline: {
      type: String,
      trim: true,
      default: '',
    },
    shortDescription: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    level: {
      type: String,
      enum: ['Beginner to Intermediate', 'Intermediate', 'All Levels', 'Advanced'],
      default: 'Beginner to Intermediate',
    },
    durationWeeks: {
      type: Number,
      required: true,
      min: 1,
    },
    durationLabel: {
      type: String,
      required: true,
      trim: true,
    },
    weeklyCommitment: {
      type: String,
      default: '10–15 hours / week',
    },
    fee: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'NGN',
      uppercase: true,
    },
    paymentOptions: {
      allowFullPayment: { type: Boolean, default: true },
      allowDeposit: { type: Boolean, default: true },
      depositAmount: { type: Number, default: 0, min: 0 },
      allowInstalments: { type: Boolean, default: false },
      instalmentCount: { type: Number, default: 2, min: 2, max: 12 },
    },
    technologies: {
      type: [String],
      default: [],
    },
    outcomes: {
      type: [String],
      default: [],
    },
    prerequisites: {
      type: [String],
      default: [],
    },
    published: {
      type: Boolean,
      default: true,
      index: true,
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Programme', programmeSchema);
