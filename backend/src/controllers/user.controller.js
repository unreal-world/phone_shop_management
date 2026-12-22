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

const getStaffList = asyncHandler(async (req, res) => {
  const staffList = await userService.getStaffList({ keyword: req.query.keyword });
  res.json({
    success: true,
    message: 'Lấy danh sách nhân viên thành công.',
    data: staffList,
  });
});

const createStaff = asyncHandler(async (req, res) => {
  const staff = await userService.createStaff(req.body);
  res.status(201).json({
    success: true,
    message: 'Tạo tài khoản nhân viên thành công!',
    data: staff,
  });
});

const updateStaff = asyncHandler(async (req, res) => {
  const staff = await userService.updateStaff(req.params.id, req.body);
  res.json({
    success: true,
    message: 'Cập nhật thông tin nhân viên thành công!',
    data: staff,
  });
});

const toggleStaffStatus = asyncHandler(async (req, res) => {
  const staff = await userService.toggleStaffStatus(req.params.id, req.body?.isActive);
  res.json({
    success: true,
    message:
      staff.isActive !== false
        ? 'Đã mở khóa tài khoản nhân viên!'
        : 'Đã khóa tài khoản nhân viên!',
    data: staff,
  });
});

const deleteStaff = asyncHandler(async (req, res) => {
  const staff = await userService.deleteStaff(req.params.id);
  res.json({
    success: true,
    message: 'Đã xóa tài khoản nhân viên!',
    data: staff,
  });
});

module.exports = {
  updateProfile,
  getMyAddresses,
  getStaffList,
  createStaff,
  updateStaff,
  toggleStaffStatus,
  deleteStaff,
};
