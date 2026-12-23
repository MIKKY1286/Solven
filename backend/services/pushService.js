const webpush = require('web-push');
const env = require('../config/env');
const { PushSubscription } = require('../models');

let vapidInitialized = false;

function isWebPushConfigured() {
  return Boolean(env.vapidPublicKey && env.vapidPrivateKey);
}

function ensureVapid() {
  if (vapidInitialized || !isWebPushConfigured()) return isWebPushConfigured();
  webpush.setVapidDetails(env.vapidSubject, env.vapidPublicKey, env.vapidPrivateKey);
  vapidInitialized = true;
  return true;
}

/**
 * Dispatch a Web Push notification (lock-screen / background OS notification)
 * to all subscribed devices belonging to the given user IDs.
 * Automatically prunes expired/unsubscribed endpoints (404 / 410).
 */
async function sendPushToUsers(userIds = [], { title, body, url = '/', tag = '', type = 'system' } = {}) {
  if (!ensureVapid()) {
    return { sent: 0, failed: 0, removed: 0, skipped: true };
  }

  const uniqueIds = [...new Set((Array.isArray(userIds) ? userIds : [userIds]).filter(Boolean).map(String))];
  if (!uniqueIds.length) {
    return { sent: 0, failed: 0, removed: 0 };
  }

  const subscriptions = await PushSubscription.find({ user: { $in: uniqueIds } }).lean();
  if (!subscriptions.length) {
    return { sent: 0, failed: 0, removed: 0 };
  }

  const payload = JSON.stringify({
    title: title || 'SOLVENN Academy',
    body: body || 'You have a new update on SOLVENN.',
    url: url || '/',
    tag: tag || `solvenn-${type}-${Date.now()}`,
    type,
    icon: '/icons/icon-192.png',
    badge: '/icons/badge-96.png',
    timestamp: Date.now(),
  });

  let sent = 0;
  let failed = 0;
  const staleIds = [];
  const succeededIds = [];

  await Promise.allSettled(
    subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.keys.p256dh,
              auth: sub.keys.auth,
            },
          },
          payload,
          {
            TTL: 60 * 60 * 24, // 24 hours
            urgency: 'high',
          }
        );
        sent += 1;
        succeededIds.push(sub._id);
      } catch (err) {
        failed += 1;
        const statusCode = err?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          staleIds.push(sub._id);
        } else {
          console.warn('[SOLVENN][WebPush] Delivery error:', statusCode || err.message);
        }
      }
    })
  );

  if (staleIds.length) {
    await PushSubscription.deleteMany({ _id: { $in: staleIds } }).catch(() => {});
  }
  if (succeededIds.length) {
    await PushSubscription.updateMany(
      { _id: { $in: succeededIds } },
      { $set: { lastSuccessAt: new Date() } }
    ).catch(() => {});
  }

  return { sent, failed, removed: staleIds.length };
}

module.exports = {
  isWebPushConfigured,
  sendPushToUsers,
};
