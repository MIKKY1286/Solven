const mongoose = require('mongoose');

const testimonialSchema = new mongoose.Schema(
  {
    authorName: { type: String, required: true, trim: true },
    authorRole: { type: String, trim: true, default: '' },
    programmeTitle: { type: String, trim: true, default: '' },
    quote: { type: String, required: true, trim: true },
    avatarUrl: { type: String, default: '' },
    published: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const faqSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    answer: { type: String, required: true, trim: true },
    category: { type: String, default: 'General' },
    order: { type: Number, default: 0 },
    published: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const settingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'platform',
      unique: true,
      index: true,
    },
    branding: {
      academyName: { type: String, default: 'SOLVENN' },
      tagline: { type: String, default: 'Learn. Build. Become.' },
      supportEmail: { type: String, default: 'admissions@solvenn.academy' },
      supportPhone: { type: String, default: '+234 (0) 800 765 8360' },
      address: { type: String, default: 'Lagos, Nigeria (Live Online Globally)' },
      socialLinks: {
        linkedin: { type: String, default: 'https://linkedin.com' },
        github: { type: String, default: 'https://github.com' },
        twitter: { type: String, default: 'https://x.com' },
        youtube: { type: String, default: 'https://youtube.com' },
      },
    },
    registration: {
      registrationsOpen: { type: Boolean, default: true },
      allowMultipleEnrollments: { type: Boolean, default: true },
      requireManualAdmissionApproval: { type: Boolean, default: true },
    },
    payment: {
      defaultCurrency: { type: String, default: 'NGN' },
      paystackEnabled: { type: Boolean, default: true },
      allowDeposits: { type: Boolean, default: true },
      allowInstalments: { type: Boolean, default: true },
      paymentInstructions: {
        type: String,
        default: 'Complete your tuition payment securely via Paystack. Your application enters admissions review immediately after server-side payment confirmation.',
      },
    },
    email: {
      senderName: { type: String, default: 'SOLVENN Academy' },
      replyTo: { type: String, default: 'admissions@solvenn.academy' },
      enableLifecycleEmails: { type: Boolean, default: true },
    },
    certificateEligibility: {
      minAttendancePercentage: { type: Number, default: 70, min: 0, max: 100 },
      minProgressPercentage: { type: Number, default: 80, min: 0, max: 100 },
      minAverageGrade: { type: Number, default: 60, min: 0, max: 100 },
      requireFullPayment: { type: Boolean, default: true },
    },
    testimonials: [testimonialSchema],
    faqs: [faqSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Setting', settingSchema);
