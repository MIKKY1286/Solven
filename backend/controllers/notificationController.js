const { Notification, PushSubscription } = require('../models');
const env = require('../config/env');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const { isWebPushConfigured, sendPushToUsers } = require('../services/pushService');
const { ROLES } = require('../utils/constants');

exports.listMyNotifications = asyncHandler(async (req, res) => {
  const [notifications, unreadCount, pushDeviceCount] = await Promise.all([
    Notification.find({ recipient: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean(),
    Notification.countDocuments({ recipient: req.user._id, read: false }),
    PushSubscription.countDocuments({ user: req.user._id }),
  ]);

  return sendSuccess(res, {
    data: notifications,
    meta: {
      unreadCount,
      pushEnabled: isWebPushConfigured(),
      pushDeviceCount,
    },
  });
});

exports.markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user._id },
    { $set: { read: true, readAt: new Date() } },
    { new: true }
  );
  if (!notification) throw new AppError('Notification not found.', 404);
  return sendSuccess(res, { message: 'Marked as read.', data: notification });
});

exports.markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { recipient: req.user._id, read: false },
    { $set: { read: true, readAt: new Date() } }
  );
  return sendSuccess(res, { message: 'All notifications marked as read.' });
});

exports.deleteNotification = asyncHandler(async (req, res) => {
  const deleted = await Notification.findOneAndDelete({
    _id: req.params.id,
    recipient: req.user._id,
  });
  if (!deleted) throw new AppError('Notification not found.', 404);
  return sendSuccess(res, { message: 'Notification removed.' });
});

// ==================================================
// WEB PUSH (LOCK-SCREEN / BACKGROUND PWA ALERTS)
// ==================================================

exports.getVapidPublicKey = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    data: {
      enabled: isWebPushConfigured(),
      publicKey: isWebPushConfigured() ? env.vapidPublicKey : '',
    },
  });
});

exports.subscribePush = asyncHandler(async (req, res) => {
  if (!isWebPushConfigured()) {
    throw new AppError('Web Push notifications are not configured on the server.', 503);
  }

  const { endpoint, keys } = req.body || {};
  if (!endpoint || !keys?.p256dh || !keys?.auth) {
    throw new AppError('Valid push subscription endpoint and encryption keys are required.', 400);
  }

  const sub = await PushSubscription.findOneAndUpdate(
    { endpoint: String(endpoint).trim() },
    {
      $set: {
        user: req.user._id,
        endpoint: String(endpoint).trim(),
        keys: {
          p256dh: String(keys.p256dh),
          auth: String(keys.auth),
        },
        userAgent: String(req.headers['user-agent'] || '').slice(0, 260),
      },
    },
    { upsert: true, new: true }
  );

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Device subscribed for lock-screen push notifications.',
    data: { id: sub._id },
  });
});

exports.unsubscribePush = asyncHandler(async (req, res) => {
  const { endpoint } = req.body || {};
  if (endpoint) {
    await PushSubscription.deleteOne({ user: req.user._id, endpoint: String(endpoint).trim() });
  } else {
    await PushSubscription.deleteMany({ user: req.user._id });
  }
  return sendSuccess(res, { message: 'Push notifications disabled for this device.' });
});

exports.sendTestPush = asyncHandler(async (req, res) => {
  if (!isWebPushConfigured()) {
    throw new AppError('Web Push VAPID keys are not configured on the server.', 503);
  }

  const roleHome =
    req.user.role === ROLES.SUPER_ADMIN
      ? '/super-admin'
      : req.user.role === ROLES.ADMIN
      ? '/admin'
      : req.user.role === ROLES.INSTRUCTOR
      ? '/instructor'
      : '/student';

  const result = await sendPushToUsers([req.user._id], {
    title: 'SOLVENN Lock-Screen Alerts Active',
    body: `Hi ${req.user.fullName}, you'll now receive live class, payment, and academy updates even when SOLVENN is closed.`,
    url: roleHome,
    type: 'system',
  });

  if (result.sent === 0) {
    throw new AppError(
      'No active push subscription found for this browser. Toggle Push Alerts on first.',
      400
    );
  }

  return sendSuccess(res, {
    message: `Test push notification sent to ${result.sent} device(s).`,
    data: result,
  });
});
