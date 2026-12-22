const express = require('express');
const productController = require('../controllers/product.controller');
const { verifyToken, optionalAuth } = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');
const upload = require('../middlewares/upload');

const router = express.Router();

router.get('/', optionalAuth, productController.getProducts);
router.get('/:id', verifyToken, authorize('ADMIN'), productController.getProductById);
router.post(
  '/',
  verifyToken,
  authorize('ADMIN'),
  upload.single('productImage'),
  productController.createProduct
);
router.put(
  '/:id',
  verifyToken,
  authorize('ADMIN'),
  upload.single('productImage'),
  productController.updateProduct
);
router.delete('/:id', verifyToken, authorize('ADMIN'), productController.deleteProduct);

module.exports = router;
