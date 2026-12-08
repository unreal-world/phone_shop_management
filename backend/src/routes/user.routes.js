const express = require('express');
const userController = require('../controllers/user.controller');
const { verifyToken } = require('../middlewares/auth');

const router = express.Router();

router.use(verifyToken);

router.put('/me', userController.updateProfile);
router.get('/me/addresses', userController.getMyAddresses);

module.exports = router;
