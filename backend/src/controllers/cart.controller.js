const asyncHandler = require('../utils/asyncHandler');
const cartService = require('../services/cart.service');

const getCart = asyncHandler(async (req, res) => {
  const cart = await cartService.getCart(req.user._id);
  res.json({
    success: true,
    message: 'Lấy giỏ hàng thành công.',
    data: cart,
  });
});

const addItem = asyncHandler(async (req, res) => {
  const cart = await cartService.addItem(req.user._id, req.body);
  res.status(201).json({
    success: true,
    message: 'Đã thêm sản phẩm vào giỏ hàng thành công!',
    data: cart,
  });
});

const updateItem = asyncHandler(async (req, res) => {
  const cart = await cartService.updateItem(req.user._id, req.params.productId, req.body.quantity);
  res.json({
    success: true,
    message: 'Cập nhật giỏ hàng thành công!',
    data: cart,
  });
});

const removeItem = asyncHandler(async (req, res) => {
  const cart = await cartService.removeItem(req.user._id, req.params.productId);
  res.json({
    success: true,
    message: 'Đã xóa sản phẩm khỏi giỏ hàng!',
    data: cart,
  });
});

const previewDiscount = asyncHandler(async (req, res) => {
  const result = await cartService.previewDiscount(req.user, req.query.code);
  res.json({
    success: true,
    message: 'Tính giảm giá thành công.',
    data: result,
  });
});

module.exports = {
  getCart,
  addItem,
  updateItem,
  removeItem,
  previewDiscount,
};
