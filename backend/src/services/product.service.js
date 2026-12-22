const fs = require('fs');
const path = require('path');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');
const { isNonEmpty, isNonNegativeNumber, isValidObjectId } = require('../utils/validators');
const {
  isCloudinaryConfigured,
  uploadImageBuffer,
  deleteCloudinaryImageByUrl,
} = require('../config/cloudinary');

const uploadDir = path.join(__dirname, '../../uploads/products');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const saveImageLocally = async (file) => {
  await fs.promises.mkdir(uploadDir, { recursive: true });
  const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
  const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
  const fullPath = path.join(uploadDir, uniqueName);
  await fs.promises.writeFile(fullPath, file.buffer);
  return `/uploads/products/${uniqueName}`;
};

const saveProductImage = async (file) => {
  if (isCloudinaryConfigured()) {
    return uploadImageBuffer(file);
  }
  return saveImageLocally(file);
};

const removeImage = async (imagePath) => {
  if (!imagePath) return;
  if (imagePath.startsWith('/uploads/products/')) {
    const fullPath = path.join(__dirname, '../..', imagePath);
    fs.unlink(fullPath, () => {});
    return;
  }
  if (imagePath.includes('res.cloudinary.com')) {
    await deleteCloudinaryImageByUrl(imagePath);
  }
};

const validateProductFields = ({ productName, brand, price, description, stockQuantity }) => {
  if (!isNonEmpty(productName)) {
    throw new AppError('Tên sản phẩm không được để trống!', 400);
  }
  if (!isNonEmpty(brand)) {
    throw new AppError('Hãng sản xuất không được để trống!', 400);
  }
  if (!isNonNegativeNumber(price)) {
    throw new AppError('Giá bán không hợp lệ!', 400);
  }
  if (!isNonEmpty(description)) {
    throw new AppError('Mô tả sản phẩm không được để trống!', 400);
  }
  if (!isNonNegativeNumber(stockQuantity)) {
    throw new AppError('Số lượng tồn kho không hợp lệ!', 400);
  }
};

const getProducts = async ({ keyword, brand, minPrice, maxPrice, sort, isAdmin }) => {
  const filter = {};
  if (!isAdmin) {
    filter.isDeleted = false;
  }

  if (isNonEmpty(keyword)) {
    filter.productName = { $regex: escapeRegex(keyword.trim()), $options: 'i' };
  }

  if (isNonEmpty(brand)) {
    filter.brand = { $regex: `^${escapeRegex(brand.trim())}$`, $options: 'i' };
  }

  const parsedMin = minPrice !== undefined && minPrice !== '' ? Number(minPrice) : null;
  const parsedMax = maxPrice !== undefined && maxPrice !== '' ? Number(maxPrice) : null;
  if (
    (parsedMin !== null && Number.isFinite(parsedMin) && parsedMin >= 0) ||
    (parsedMax !== null && Number.isFinite(parsedMax) && parsedMax >= 0)
  ) {
    filter.price = {};
    if (parsedMin !== null && Number.isFinite(parsedMin) && parsedMin >= 0) {
      filter.price.$gte = parsedMin;
    }
    if (parsedMax !== null && Number.isFinite(parsedMax) && parsedMax >= 0) {
      filter.price.$lte = parsedMax;
    }
  }

  let sortOption = { _id: -1 };
  if (sort === 'price_asc') {
    sortOption = { price: 1 };
  } else if (sort === 'price_desc') {
    sortOption = { price: -1 };
  }

  return Product.find(filter).sort(sortOption);
};

const getProductById = async (id) => {
  if (!isValidObjectId(id)) {
    throw new AppError('ID sản phẩm không hợp lệ!', 400);
  }

  const product = await Product.findById(id);
  if (!product) {
    throw new AppError('Không tìm thấy sản phẩm!', 404);
  }
  return product;
};

const createProduct = async (body, file) => {
  let uploadedImageUrl = null;
  try {
    validateProductFields(body);

    if (!file) {
      throw new AppError('Hình ảnh sản phẩm là bắt buộc khi thêm sản phẩm mới!', 400);
    }

    uploadedImageUrl = await saveProductImage(file);

    const product = await Product.create({
      productName: body.productName.trim(),
      brand: body.brand.trim(),
      price: Number(body.price),
      stockQuantity: Number(body.stockQuantity),
      description: body.description.trim(),
      image: uploadedImageUrl,
      isDeleted: false,
    });

    return product;
  } catch (err) {
    if (uploadedImageUrl) {
      await removeImage(uploadedImageUrl);
    }
    throw err;
  }
};

const updateProduct = async (id, body, file) => {
  let uploadedImageUrl = null;
  try {
    if (!isValidObjectId(id)) {
      throw new AppError('ID sản phẩm không hợp lệ!', 400);
    }

    validateProductFields(body);

    const product = await Product.findById(id);
    if (!product) {
      throw new AppError('Không tìm thấy sản phẩm!', 404);
    }

    const oldImage = product.image;

    product.productName = body.productName.trim();
    product.brand = body.brand.trim();
    product.price = Number(body.price);
    product.stockQuantity = Number(body.stockQuantity);
    product.description = body.description.trim();

    if (file) {
      uploadedImageUrl = await saveProductImage(file);
      product.image = uploadedImageUrl;
    }

    await product.save();

    if (uploadedImageUrl && oldImage) {
      await removeImage(oldImage);
    }

    return product;
  } catch (err) {
    if (uploadedImageUrl) {
      await removeImage(uploadedImageUrl);
    }
    throw err;
  }
};

const softDeleteProduct = async (id) => {
  if (!isValidObjectId(id)) {
    throw new AppError('ID sản phẩm không hợp lệ!', 400);
  }

  const product = await Product.findByIdAndUpdate(id, { isDeleted: true }, { new: true });
  if (!product) {
    throw new AppError('Không tìm thấy sản phẩm!', 404);
  }
  return product;
};

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  softDeleteProduct,
};
