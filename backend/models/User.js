const mongoose = require('mongoose');
const { ROLES, ADMIN_PERMISSIONS } = require('../utils/constants');

const userSchema = new mongoose.Schema(
  {
    firebaseUid: {
      type: String,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      select: false,
    },
    authProvider: {
      type: String,
      enum: ['local', 'google', 'both'],
      default: 'local',
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    avatarUrl: {
      type: String,
      default: '',
    },
    role: {
      type: String,
      enum: Object.values(ROLES),
      default: ROLES.STUDENT,
      index: true,
    },
    permissions: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => arr.every((p) => ADMIN_PERMISSIONS.includes(p)),
        message: 'Invalid administrator permission specified.',
      },
    },
    status: {
      type: String,
      enum: ['active', 'suspended', 'pending', 'inactive'],
      default: 'active',
      index: true,
    },
    preferences: {
      emailNotifications: { type: Boolean, default: true },
      classReminders: { type: Boolean, default: true },
      timezone: { type: String, default: 'Africa/Lagos' },
    },
    lastLoginAt: {
      type: Date,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

userSchema.pre('validate', function (next) {
  if (!this.firebaseUid) this.firebaseUid = undefined;
  next();
});

userSchema.index(
  { firebaseUid: 1 },
  { unique: true, partialFilterExpression: { firebaseUid: { $type: 'string' } } }
);
userSchema.index({ role: 1, status: 1 });
userSchema.index({ fullName: 'text', email: 'text' });

module.exports = mongoose.model('User', userSchema);
