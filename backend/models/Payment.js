const mongoose = require('mongoose');
const { PAYMENT_STATUSES, PAYMENT_TYPES } = require('../utils/constants');

const paymentSchema = new mongoose.Schema(
  {
    reference: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    receiptNumber: {
      type: String,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
      index: true,
    },
    enrollment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Enrollment',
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
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'NGN',
      uppercase: true,
    },
    paymentType: {
      type: String,
      enum: Object.values(PAYMENT_TYPES),
      default: PAYMENT_TYPES.FULL,
    },
    instalmentNumber: {
      type: Number,
      default: 1,
    },
    status: {
      type: String,
      enum: Object.values(PAYMENT_STATUSES),
      default: PAYMENT_STATUSES.PENDING,
      index: true,
    },
    provider: {
      type: String,
      default: 'paystack',
    },
    channel: {
      type: String,
      default: '',
    },
    paystackAccessCode: {
      type: String,
      default: '',
    },
    paystackAuthorizationUrl: {
      type: String,
      default: '',
    },
    paystackTransactionId: {
      type: String,
      default: '',
    },
    paystackMetadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    verifiedServerSide: {
      type: Boolean,
      default: false,
    },
    paidAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

paymentSchema.pre('validate', function (next) {
  if (!this.receiptNumber) this.receiptNumber = undefined;
  next();
});

paymentSchema.index(
  { receiptNumber: 1 },
  { unique: true, partialFilterExpression: { receiptNumber: { $type: 'string' } } }
);
paymentSchema.index({ status: 1, createdAt: -1 });
paymentSchema.index({ programme: 1, status: 1 });

module.exports = mongoose.model('Payment', paymentSchema);
