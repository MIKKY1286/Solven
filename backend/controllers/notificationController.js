const { Notification } = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');

exports.listMyNotifications = asyncHandler(async (req, res) => {
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ recipient: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean(),
    Notification.countDocuments({ recipient: req.user._id, read: false }),
  ]);

  return sendSuccess(res, {
    data: notifications,
    meta: { unreadCount },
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
