const asyncHandler = require('../utils/asyncHandler');
const productService = require('../services/product.service');

const getProducts = asyncHandler(async (req, res) => {
  const canManageProducts = Boolean(req.user && ['ADMIN', 'STAFF'].includes(req.user.role));
  const products = await productService.getProducts({
    keyword: req.query.keyword,
    brand: req.query.brand,
    minPrice: req.query.minPrice,
    maxPrice: req.query.maxPrice,
    sort: req.query.sort,
    isAdmin: canManageProducts,
  });

  res.json({
    success: true,
    message: 'Lấy danh sách sản phẩm thành công.',
    data: products,
  });
});

const getProductById = asyncHandler(async (req, res) => {
  const product = await productService.getProductById(req.params.id);
  res.json({
    success: true,
    message: 'Lấy thông tin sản phẩm thành công.',
    data: product,
  });
});

const createProduct = asyncHandler(async (req, res) => {
  const product = await productService.createProduct(req.body, req.file);
  res.status(201).json({
    success: true,
    message: 'Thêm sản phẩm thành công!',
    data: product,
  });
});

const updateProduct = asyncHandler(async (req, res) => {
  const product = await productService.updateProduct(req.params.id, req.body, req.file);
  res.json({
    success: true,
    message: 'Cập nhật sản phẩm thành công!',
    data: product,
  });
});

const deleteProduct = asyncHandler(async (req, res) => {
  const product = await productService.softDeleteProduct(req.params.id);
  res.json({
    success: true,
    message: 'Đã xóa sản phẩm thành công!',
    data: product,
  });
});

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
