const asyncHandler = require('../utils/asyncHandler');
const orderService = require('../services/order.service');

const createOrder = asyncHandler(async (req, res) => {
  const result = await orderService.createOrder(req.user, req.body);
  res.status(201).json({
    success: true,
    message: result.message,
    data: {
      order: result.order,
      paymentMessage: result.paymentMessage,
      discountDescription: result.discountDescription,
    },
  });
});

const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await orderService.getMyOrders(req.user._id);
  res.json({
    success: true,
    message: 'Lấy danh sách đơn hàng thành công.',
    data: orders,
  });
});

const getAllOrders = asyncHandler(async (req, res) => {
  const orders = await orderService.getAllOrders({
    keyword: req.query.keyword,
    sort: req.query.sort,
  });
  res.json({
    success: true,
    message: 'Lấy toàn bộ đơn hàng thành công.',
    data: orders,
  });
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await orderService.updateOrderStatus(req.params.id, req.body.status, req.user._id);
  res.json({
    success: true,
    message: 'Đã cập nhật trạng thái đơn hàng thành công!',
    data: order,
  });
});

module.exports = {
  createOrder,
  getMyOrders,
  getAllOrders,
  updateOrderStatus,
};
