const express = require('express');
const orderController = require('../controllers/order.controller');
const { verifyToken } = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');

const router = express.Router();

router.use(verifyToken);

router.post('/', orderController.createOrder);
router.get('/my', orderController.getMyOrders);
router.get('/', authorize('ADMIN', 'STAFF'), orderController.getAllOrders);
router.put('/:id/status', authorize('ADMIN', 'STAFF'), orderController.updateOrderStatus);

module.exports = router;
