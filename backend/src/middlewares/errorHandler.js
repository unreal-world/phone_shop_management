const multer = require('multer');

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Lỗi hệ thống, vui lòng thử lại sau.';

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Kích thước hình ảnh vượt quá giới hạn 2MB!';
    } else {
      message = `Lỗi tải lên tệp: ${err.message}`;
    }
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = 'ID không hợp lệ!';
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0];
    if (field === 'username') {
      message = 'Tên đăng nhập đã tồn tại!';
    } else if (field === 'email') {
      message = 'Email đã được sử dụng!';
    } else {
      message = 'Dữ liệu đã tồn tại!';
    }
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.';
  }

  if (statusCode === 500) {
    console.error('[Server Error]', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
};

module.exports = errorHandler;
