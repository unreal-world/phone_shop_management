const express = require('express');
const userController = require('../controllers/user.controller');
const { verifyToken } = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');

const router = express.Router();

router.use(verifyToken);

router.put('/me', userController.updateProfile);
router.get('/me/addresses', userController.getMyAddresses);

// Quản lý nhân viên (chỉ ADMIN)
router.get('/staff', authorize('ADMIN'), userController.getStaffList);
router.post('/staff', authorize('ADMIN'), userController.createStaff);
router.put('/staff/:id', authorize('ADMIN'), userController.updateStaff);
router.patch('/staff/:id/status', authorize('ADMIN'), userController.toggleStaffStatus);
router.delete('/staff/:id', authorize('ADMIN'), userController.deleteStaff);

module.exports = router;
