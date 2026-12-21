const Cart = require('../models/Cart');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');
const { isValidObjectId, isPositiveInt } = require('../utils/validators');
const DiscountStrategySelector = require('../strategy/discount/DiscountStrategySelector');

const formatCartResponse = (cart) => {
  if (!cart) {
    return { items: [], rawTotal: 0 };
  }

  const validItems = cart.items.filter((item) => item.product);
  let rawTotal = 0;
  for (const item of validItems) {
    rawTotal += item.product.price * item.quantity;
  }

  return {
    items: validItems,
    rawTotal,
  };
};

const getCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId }).populate('items.product');
  return formatCartResponse(cart);
};

const addItem = async (userId, { productId, quantity = 1 }) => {
  if (!isValidObjectId(productId)) {
    throw new AppError('ID sản phẩm không hợp lệ!', 400);
  }

  const qty = Number(quantity);
  if (!isPositiveInt(qty)) {
    throw new AppError('Số lượng sản phẩm phải là số nguyên dương!', 400);
  }

  const product = await Product.findById(productId);
  if (!product) {
    throw new AppError('Không tìm thấy sản phẩm!', 404);
  }

  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = new Cart({ user: userId, items: [] });
  }

  const existingItem = cart.items.find((item) => item.product.toString() === productId);
  if (existingItem) {
    existingItem.quantity += qty;
  } else {
    cart.items.push({ product: productId, quantity: qty });
  }

  await cart.save();
  await cart.populate('items.product');
  return formatCartResponse(cart);
};

const updateItem = async (userId, productId, quantity) => {
  if (!isValidObjectId(productId)) {
    throw new AppError('ID sản phẩm không hợp lệ!', 400);
  }

  const qty = Number(quantity);
  if (!Number.isInteger(qty)) {
    throw new AppError('Số lượng không hợp lệ!', 400);
  }

  const cart = await Cart.findOne({ user: userId });
  if (!cart) {
    return { items: [], rawTotal: 0 };
  }

  if (qty <= 0) {
    cart.items = cart.items.filter((item) => item.product.toString() !== productId);
  } else {
    const existingItem = cart.items.find((item) => item.product.toString() === productId);
    if (existingItem) {
      existingItem.quantity = qty;
    }
  }

  await cart.save();
  await cart.populate('items.product');
  return formatCartResponse(cart);
};

const removeItem = async (userId, productId) => {
  if (!isValidObjectId(productId)) {
    throw new AppError('ID sản phẩm không hợp lệ!', 400);
  }

  const cart = await Cart.findOne({ user: userId });
  if (!cart) {
    return { items: [], rawTotal: 0 };
  }

  cart.items = cart.items.filter((item) => item.product.toString() !== productId);
  await cart.save();
  await cart.populate('items.product');
  return formatCartResponse(cart);
};

const previewDiscount = async (user, code) => {
  const { rawTotal } = await getCart(user._id);
  const cleanCode = typeof code === 'string' ? code.trim() : '';
  const strategy = DiscountStrategySelector.select(cleanCode, user);
  const discountedTotal = strategy.applyDiscount(rawTotal);
  const saved = rawTotal - discountedTotal;
  const description =
    cleanCode.length > 0 && saved === 0
      ? 'Mã giảm giá không hợp lệ hoặc không tồn tại!'
      : strategy.getDescription();

  return {
    rawTotal,
    discountedTotal,
    saved,
    description,
  };
};

module.exports = {
  getCart,
  addItem,
  updateItem,
  removeItem,
  previewDiscount,
};
