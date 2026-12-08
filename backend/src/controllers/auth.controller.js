const asyncHandler = require('../utils/asyncHandler');
const userService = require('../services/user.service');

const register = asyncHandler(async (req, res) => {
  const user = await userService.register(req.body);
  res.status(201).json({
    success: true,
    message: 'Đăng ký thành công! Vui lòng đăng nhập.',
    data: user,
  });
});

const login = asyncHandler(async (req, res) => {
  const result = await userService.login(req.body);
  res.json({
    success: true,
    message: 'Đăng nhập thành công!',
    data: result,
  });
});

const getMe = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(req.user._id);
  res.json({
    success: true,
    message: 'Lấy thông tin tài khoản thành công.',
    data: user,
  });
});

const lookupForgotPassword = asyncHandler(async (req, res) => {
  const result = await userService.lookupForgotPassword(req.query.username);
  res.json({
    success: true,
    message: 'Tìm thấy tài khoản hợp lệ.',
    data: result,
  });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const result = await userService.createPasswordResetToken(req.body);
  res.json({
    success: true,
    message: `Đã gửi email đặt lại mật khẩu đến: ${result.email}. Vui lòng kiểm tra hộp thư của bạn!`,
    data: result,
  });
});

const validateResetToken = asyncHandler(async (req, res) => {
  await userService.validatePasswordResetToken(req.params.token);
  res.json({
    success: true,
    message: 'Liên kết đặt lại mật khẩu hợp lệ.',
    data: { token: req.params.token },
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  await userService.resetPassword(req.body);
  res.json({
    success: true,
    message: 'Đặt lại mật khẩu thành công! Vui lòng đăng nhập.',
    data: null,
  });
});

module.exports = {
  register,
  login,
  getMe,
  lookupForgotPassword,
  forgotPassword,
  validateResetToken,
  resetPassword,
};
