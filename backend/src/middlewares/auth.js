const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const extractBearerToken = (req) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
};

const verifyToken = asyncHandler(async (req, res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    return next(new AppError('Vui lòng đăng nhập để tiếp tục.', 401));
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return next(new AppError('Phiên đăng nhập không hợp lệ hoặc đã hết hạn.', 401));
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    return next(new AppError('Tài khoản không còn tồn tại.', 401));
  }
  if (user.isActive === false) {
    return next(new AppError('Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.', 403));
  }

  req.user = user;
  next();
});

const optionalAuth = async (req, res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    req.user = user && user.isActive !== false ? user : null;
  } catch (err) {
    req.user = null;
  }

  next();
};

module.exports = {
  verifyToken,
  optionalAuth,
};
