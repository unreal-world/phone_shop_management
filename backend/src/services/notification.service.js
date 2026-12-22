const Notification = require('../models/Notification');
const AppError = require('../utils/AppError');
const { isValidObjectId } = require('../utils/validators');

const createNotification = async ({ userId, orderId = null, title, message, type = 'SYSTEM' }) => {
  if (!userId || !isValidObjectId(userId)) return null;

  return Notification.create({
    user: userId,
    order: orderId && isValidObjectId(orderId) ? orderId : null,
    title,
    message,
    type,
    isRead: false,
  });
};

const getMyNotifications = async (userId, { limit = 20 } = {}) => {
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 50);

  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ user: userId }).sort({ createdAt: -1 }).limit(safeLimit),
    Notification.countDocuments({ user: userId, isRead: false }),
  ]);

  return {
    notifications,
    unreadCount,
  };
};

const markAsRead = async (userId, notificationId) => {
  if (!isValidObjectId(notificationId)) {
    throw new AppError('ID thông báo không hợp lệ!', 400);
  }

  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, user: userId },
    { isRead: true },
    { new: true }
  );

  if (!notification) {
    throw new AppError('Không tìm thấy thông báo!', 404);
  }

  const unreadCount = await Notification.countDocuments({ user: userId, isRead: false });
  return { notification, unreadCount };
};

const markAllAsRead = async (userId) => {
  await Notification.updateMany({ user: userId, isRead: false }, { isRead: true });
  return { unreadCount: 0 };
};

const deleteNotification = async (userId, notificationId) => {
  if (!isValidObjectId(notificationId)) {
    throw new AppError('ID thông báo không hợp lệ!', 400);
  }

  const deleted = await Notification.findOneAndDelete({ _id: notificationId, user: userId });
  if (!deleted) {
    throw new AppError('Không tìm thấy thông báo!', 404);
  }

  const unreadCount = await Notification.countDocuments({ user: userId, isRead: false });
  return { unreadCount };
};

module.exports = {
  createNotification,
  getMyNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
};
