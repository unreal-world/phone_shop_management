const asyncHandler = require('../utils/asyncHandler');
const notificationService = require('../services/notification.service');

const getMyNotifications = asyncHandler(async (req, res) => {
  const data = await notificationService.getMyNotifications(req.user._id, {
    limit: req.query.limit,
  });
  res.json({
    success: true,
    message: 'Lấy danh sách thông báo thành công.',
    data,
  });
});

const markAsRead = asyncHandler(async (req, res) => {
  const data = await notificationService.markAsRead(req.user._id, req.params.id);
  res.json({
    success: true,
    message: 'Đã đánh dấu thông báo là đã đọc.',
    data,
  });
});

const markAllAsRead = asyncHandler(async (req, res) => {
  const data = await notificationService.markAllAsRead(req.user._id);
  res.json({
    success: true,
    message: 'Đã đánh dấu tất cả thông báo là đã đọc.',
    data,
  });
});

const deleteNotification = asyncHandler(async (req, res) => {
  const data = await notificationService.deleteNotification(req.user._id, req.params.id);
  res.json({
    success: true,
    message: 'Đã xóa thông báo.',
    data,
  });
});

module.exports = {
  getMyNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
};
