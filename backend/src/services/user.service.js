const crypto = require('crypto');
const User = require('../models/User');
const PasswordResetToken = require('../models/PasswordResetToken');
const AppError = require('../utils/AppError');
const generateToken = require('../utils/generateToken');
const { isNonEmpty, isValidEmail } = require('../utils/validators');
const mailService = require('./mail.service');

const sanitizeUser = (user) => {
  const obj = user.toObject ? user.toObject() : { ...user };
  delete obj.password;
  return obj;
};

const register = async ({ username, password, confirmPassword, fullName, email, phoneNumber }) => {
  if (!isNonEmpty(username)) {
    throw new AppError('Tên đăng nhập không được để trống!', 400);
  }
  const cleanUsername = username.trim();

  if (!password || typeof password !== 'string' || password.length === 0) {
    throw new AppError('Mật khẩu không được để trống!', 400);
  }

  if (password !== confirmPassword) {
    throw new AppError('Mật khẩu xác nhận không khớp!', 400);
  }

  const existingUsername = await User.findOne({ username: cleanUsername });
  if (existingUsername) {
    throw new AppError('Tên đăng nhập đã tồn tại!', 400);
  }

  if (!isNonEmpty(fullName)) {
    throw new AppError('Họ và tên không được để trống!', 400);
  }
  const cleanFullName = fullName.trim();

  if (!isNonEmpty(email)) {
    throw new AppError('Email là bắt buộc!', 400);
  }
  const cleanEmail = email.trim().toLowerCase();

  if (!isValidEmail(cleanEmail)) {
    throw new AppError('Email không đúng định dạng chuẩn (ví dụ: example@email.com)!', 400);
  }

  const existingEmail = await User.findOne({ email: cleanEmail });
  if (existingEmail) {
    throw new AppError('Email đã được sử dụng!', 400);
  }

  const user = await User.create({
    username: cleanUsername,
    password,
    fullName: cleanFullName,
    email: cleanEmail,
    phoneNumber: typeof phoneNumber === 'string' ? phoneNumber.trim() : '',
    role: 'CUSTOMER',
  });

  return sanitizeUser(user);
};

const login = async ({ username, password }) => {
  if (!isNonEmpty(username) || !password) {
    throw new AppError('Tên đăng nhập hoặc mật khẩu không đúng!', 401);
  }

  const user = await User.findOne({ username: username.trim() }).select('+password');
  if (!user) {
    throw new AppError('Tên đăng nhập hoặc mật khẩu không đúng!', 401);
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Tên đăng nhập hoặc mật khẩu không đúng!', 401);
  }

  const token = generateToken(user);
  return {
    token,
    user: sanitizeUser(user),
  };
};

const getUserById = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('Không tìm thấy tài khoản!', 404);
  }
  return sanitizeUser(user);
};

const lookupForgotPassword = async (username) => {
  if (!isNonEmpty(username)) {
    throw new AppError('Vui lòng nhập tên tài khoản trước khi chọn Quên mật khẩu!', 400);
  }

  const cleanUsername = username.trim();
  const user = await User.findOne({ username: cleanUsername });
  if (!user) {
    throw new AppError(`Tài khoản "${cleanUsername}" không tồn tại trong hệ thống!`, 404);
  }

  if (!isNonEmpty(user.email)) {
    throw new AppError(`Tài khoản "${cleanUsername}" chưa thiết lập địa chỉ email!`, 400);
  }

  return {
    username: user.username,
    email: user.email,
  };
};

const createPasswordResetToken = async ({ username, email }) => {
  let user = null;
  if (isNonEmpty(username)) {
    user = await User.findOne({ username: username.trim() });
  } else if (isNonEmpty(email)) {
    user = await User.findOne({ email: email.trim().toLowerCase() });
  }

  if (!user) {
    throw new AppError('Không tìm thấy tài khoản tương ứng!', 404);
  }

  if (!isNonEmpty(user.email)) {
    throw new AppError('Tài khoản này chưa có email đăng ký!', 400);
  }

  const token = crypto.randomUUID();
  const expiryDate = new Date(Date.now() + 15 * 60 * 1000); // 15 phút

  await PasswordResetToken.create({
    token,
    user: user._id,
    expiryDate,
    isUsed: false,
  });

  await mailService.sendResetPasswordEmail(user, token);

  return {
    username: user.username,
    email: user.email,
  };
};

const validatePasswordResetToken = async (token) => {
  if (!isNonEmpty(token)) {
    throw new AppError('Liên kết không hợp lệ (thiếu mã token xác thực)!', 400);
  }

  const resetToken = await PasswordResetToken.findOne({ token: token.trim() });
  if (!resetToken || resetToken.isUsed || resetToken.expiryDate < new Date()) {
    throw new AppError('Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn!', 400);
  }

  return resetToken;
};

const resetPassword = async ({ token, newPassword, confirmPassword }) => {
  if (!newPassword || newPassword !== confirmPassword) {
    throw new AppError('Mật khẩu xác nhận không khớp!', 400);
  }

  const resetToken = await validatePasswordResetToken(token);
  const user = await User.findById(resetToken.user).select('+password');
  if (!user) {
    throw new AppError('Không tìm thấy tài khoản tương ứng!', 404);
  }

  user.password = newPassword;
  await user.save();

  resetToken.isUsed = true;
  await resetToken.save();
};

const updateProfile = async (userId, { fullName, phoneNumber, newPassword, confirmNewPassword }) => {
  const user = await User.findById(userId).select('+password');
  if (!user) {
    throw new AppError('Không tìm thấy tài khoản!', 404);
  }

  if (fullName !== undefined) {
    user.fullName = typeof fullName === 'string' ? fullName.trim() : '';
  }
  if (phoneNumber !== undefined) {
    user.phoneNumber = typeof phoneNumber === 'string' ? phoneNumber.trim() : '';
  }

  if (newPassword && newPassword.length > 0) {
    if (newPassword !== confirmNewPassword) {
      throw new AppError('Mật khẩu xác nhận không khớp!', 400);
    }
    user.password = newPassword;
  }

  await user.save();
  return sanitizeUser(user);
};

const getUserAddresses = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('Không tìm thấy tài khoản!', 404);
  }
  return user.addresses || [];
};

module.exports = {
  register,
  login,
  getUserById,
  lookupForgotPassword,
  createPasswordResetToken,
  validatePasswordResetToken,
  resetPassword,
  updateProfile,
  getUserAddresses,
};
