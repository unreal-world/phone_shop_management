const asyncHandler = require('../utils/asyncHandler');
const userService = require('../services/user.service');

const updateProfile = asyncHandler(async (req, res) => {
  const user = await userService.updateProfile(req.user._id, req.body);
  res.json({
    success: true,
    message: 'Cập nhật thông tin thành công!',
    data: user,
  });
});

const getMyAddresses = asyncHandler(async (req, res) => {
  const addresses = await userService.getUserAddresses(req.user._id);
  res.json({
    success: true,
    message: 'Lấy danh sách địa chỉ thành công.',
    data: addresses,
  });
});

module.exports = {
  updateProfile,
  getMyAddresses,
};
