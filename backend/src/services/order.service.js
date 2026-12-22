const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { isNonEmpty, isValidObjectId } = require('../utils/validators');

// 3 Design Patterns dùng trong Order: Strategy, Factory Method, Observer
const DiscountStrategySelector = require('../strategy/discount/DiscountStrategySelector');
const NoDiscountStrategy = require('../strategy/discount/NoDiscountStrategy');
const PaymentProcessorFactory = require('../factory/payment/PaymentProcessorFactory');
const OrderNotificationSubject = require('../observer/ConcreteSubject/OrderNotificationSubject');
const AdminObserver = require('../observer/ConcreteObserver/AdminObserver');
const StaffObserver = require('../observer/ConcreteObserver/StaffObserver');
const CustomerObserver = require('../observer/ConcreteObserver/CustomerObserver');

// Đăng ký Observer 1 lần khi khởi tạo module (giống OrderServiceImpl constructor)
const orderSubject = new OrderNotificationSubject();
orderSubject.addObserver(new AdminObserver());
orderSubject.addObserver(new StaffObserver());
orderSubject.addObserver(new CustomerObserver());

const STATUS_NOTIFICATION_MAP = {
  PROCESSING: {
    title: 'Đơn hàng đang được xử lý',
    buildMessage: (shortId) => `Đơn hàng #${shortId} của bạn đang được cửa hàng xử lý.`,
  },
  DELIVERING: {
    title: 'Đơn hàng đang được giao',
    buildMessage: (shortId) =>
      `Đơn hàng #${shortId} đã được bàn giao cho đơn vị vận chuyển và đang trên đường đến bạn.`,
  },
  DELIVERED: {
    title: 'Giao hàng thành công',
    buildMessage: (shortId) =>
      `Đơn hàng #${shortId} đã được giao thành công. Cảm ơn bạn đã mua sắm tại PhoneStore!`,
  },
  CANCELLED: {
    title: 'Đơn hàng đã bị hủy',
    buildMessage: (shortId) =>
      `Đơn hàng #${shortId} của bạn đã bị hủy. Vui lòng liên hệ cửa hàng nếu cần hỗ trợ.`,
  },
};

const attachOrderComputedFields = (order) => {
  const obj = order.toObject ? order.toObject() : { ...order };
  const rawTotal = (obj.items || []).reduce((sum, item) => sum + (item.totalPrice || 0), 0);
  return {
    ...obj,
    rawTotal,
  };
};

const createOrder = async (user, payload) => {
  const {
    receiver,
    phoneNumber,
    selectedAddressId,
    city = '',
    ward = '',
    street = '',
    houseNumber = '',
    paymentMethod,
    discountCode,
  } = payload;

  if (!isNonEmpty(receiver)) {
    throw new AppError('Họ và tên người nhận không được để trống.', 400);
  }
  if (!isNonEmpty(phoneNumber)) {
    throw new AppError('Số điện thoại không được để trống.', 400);
  }

  const cart = await Cart.findOne({ user: user._id }).populate('items.product');
  const validCartItems = cart ? cart.items.filter((item) => item.product) : [];
  if (validCartItems.length === 0) {
    throw new AppError('Giỏ hàng trống.', 400);
  }

  // Giải quyết địa chỉ giao hàng (lưu vào user.addresses nếu là 'new', sau đó snapshot vào Order)
  let addressSnapshot;
  const userDoc = await User.findById(user._id);

  if (!selectedAddressId || selectedAddressId === 'new') {
    const newAddr = {
      city: typeof city === 'string' ? city.trim() : '',
      ward: typeof ward === 'string' ? ward.trim() : '',
      street: typeof street === 'string' ? street.trim() : '',
      houseNumber: typeof houseNumber === 'string' ? houseNumber.trim() : '',
    };
    if (!newAddr.city || !newAddr.ward || !newAddr.street || !newAddr.houseNumber) {
      throw new AppError(
        'Vui lòng nhập đầy đủ địa chỉ giao hàng (Thành phố/Tỉnh, Phường/Xã, Tên đường, Số nhà)!',
        400
      );
    }
    userDoc.addresses.push(newAddr);
    await userDoc.save();
    addressSnapshot = newAddr;
  } else {
    const existingAddr = userDoc.addresses.id(selectedAddressId);
    if (!existingAddr) {
      throw new AppError('Địa chỉ giao hàng không hợp lệ.', 400);
    }
    addressSnapshot = {
      city: (existingAddr.city || '').trim(),
      ward: (existingAddr.ward || '').trim(),
      street: (existingAddr.street || '').trim(),
      houseNumber: (existingAddr.houseNumber || '').trim(),
    };
    if (
      !addressSnapshot.city ||
      !addressSnapshot.ward ||
      !addressSnapshot.street ||
      !addressSnapshot.houseNumber
    ) {
      throw new AppError(
        'Địa chỉ đã lưu bị thiếu thông tin. Vui lòng chọn nhập địa chỉ mới đầy đủ!',
        400
      );
    }
  }

  // Tính tổng tiền gốc & tạo items (embed OrderDetail)
  let rawTotal = 0;
  const orderItems = validCartItems.map((item) => {
    const unitPrice = item.product.price;
    const totalPrice = unitPrice * item.quantity;
    rawTotal += totalPrice;
    return {
      product: item.product._id,
      quantity: item.quantity,
      unitPrice,
      totalPrice,
    };
  });

  // Strategy Pattern: áp dụng giảm giá
  const discountStrategy = DiscountStrategySelector.select(discountCode, user);
  const finalTotal = discountStrategy.applyDiscount(rawTotal);
  const discountAmount = rawTotal - finalTotal;

  // Lưu Order
  const order = await Order.create({
    user: user._id,
    orderDate: new Date(),
    orderStatus: 'PROCESSING',
    address: addressSnapshot,
    receiver: receiver.trim(),
    phoneNumber: phoneNumber.trim(),
    items: orderItems,
    discount: discountAmount,
    finalTotal,
  });

  // Observer Pattern: thông báo đơn hàng mới
  const shortOrderId = order._id.toString().slice(-6).toUpperCase();
  orderSubject.notifyObservers(`Đơn hàng mới đã được tạo: ${order._id}`, {
    userId: user._id,
    orderId: order._id,
    title: 'Đặt hàng thành công',
    customerMessage: `Đơn hàng #${shortOrderId} đã được tiếp nhận và đang chờ cửa hàng xử lý.`,
    type: 'ORDER_CREATED',
  });

  // Trừ tồn kho (giữ đúng hành vi code Java cũ)
  for (const item of validCartItems) {
    await Product.findByIdAndUpdate(item.product._id, {
      $inc: { stockQuantity: -item.quantity },
    });
  }

  // Factory Method Pattern: xử lý thanh toán
  let paymentMessage;
  try {
    const creator = PaymentProcessorFactory.getCreator(paymentMethod);
    const processor = creator.createPaymentProcessor();
    paymentMessage = processor.processPayment(order, finalTotal);
  } catch (err) {
    paymentMessage = `Đặt hàng thành công, nhưng không thể xử lý thanh toán: ${err.message}`;
  }

  // Xóa giỏ hàng
  cart.items = [];
  await cart.save();

  const discountInfo =
    discountStrategy instanceof NoDiscountStrategy ? '' : ` | ${discountStrategy.getDescription()}`;
  const message = `Đặt hàng thành công! Mã đơn hàng: ${order._id}${discountInfo}. ${paymentMessage}`;

  await order.populate('items.product', 'productName image price');

  return {
    order: attachOrderComputedFields(order),
    paymentMessage,
    discountDescription: discountStrategy.getDescription(),
    message,
  };
};

const getMyOrders = async (userId) => {
  const orders = await Order.find({ user: userId })
    .sort({ orderDate: -1 })
    .populate('items.product', 'productName image price');

  return orders.map(attachOrderComputedFields);
};

const getAllOrders = async ({ keyword, sort }) => {
  const dateSortDir = sort === 'date_asc' ? 1 : -1;
  const allOrders = await Order.find()
    .sort({ orderDate: dateSortDir })
    .populate('user', 'username fullName email phoneNumber role')
    .populate('updatedBy', 'username fullName role')
    .populate('items.product', 'productName image price');

  // Nhóm theo user như OrderController.listOrders để lọc & sắp xếp nhất quán
  const userMap = new Map();
  for (const order of allOrders) {
    if (!order.user) continue;
    const uid = order.user._id.toString();
    if (!userMap.has(uid)) {
      userMap.set(uid, { user: order.user, orders: [] });
    }
    userMap.get(uid).orders.push(attachOrderComputedFields(order));
  }

  const kw = isNonEmpty(keyword) ? keyword.trim().toLowerCase() : '';
  let entries = Array.from(userMap.values());

  if (kw) {
    entries = entries.filter(({ user, orders }) => {
      const fullName = (user.fullName || '').toLowerCase();
      const username = (user.username || '').toLowerCase();
      if (fullName.includes(kw) || username.includes(kw)) return true;

      return orders.some(
        (o) =>
          (o.receiver || '').toLowerCase().includes(kw) ||
          o._id.toString().toLowerCase().includes(kw)
      );
    });
  }

  const collator = new Intl.Collator('vi', { sensitivity: 'base' });
  const getDisplayName = (u) =>
    u.fullName && u.fullName.trim().length > 0 ? u.fullName.trim() : u.username || '';

  if (sort === 'name_asc') {
    entries.sort((a, b) => collator.compare(getDisplayName(a.user), getDisplayName(b.user)));
  } else if (sort === 'name_desc') {
    entries.sort((a, b) => collator.compare(getDisplayName(b.user), getDisplayName(a.user)));
  }

  // Trả danh sách phẳng đã lọc & sắp xếp theo thứ tự khách hàng (frontend có thể nhóm theo user._id)
  const result = [];
  for (const entry of entries) {
    for (const order of entry.orders) {
      result.push(order);
    }
  }
  return result;
};

const updateOrderStatus = async (orderId, status, updatedByUserId = null) => {
  if (!isValidObjectId(orderId)) {
    throw new AppError('ID đơn hàng không hợp lệ!', 400);
  }

  if (!Order.ORDER_STATUS.includes(status)) {
    throw new AppError('Trạng thái đơn hàng không hợp lệ!', 400);
  }

  const updateFields = { orderStatus: status };
  if (updatedByUserId && isValidObjectId(updatedByUserId)) {
    updateFields.updatedBy = updatedByUserId;
  }

  const order = await Order.findByIdAndUpdate(orderId, updateFields, { new: true })
    .populate('user', 'username fullName email phoneNumber role')
    .populate('updatedBy', 'username fullName role')
    .populate('items.product', 'productName image price');

  if (!order) {
    throw new AppError('Không tìm thấy đơn hàng!', 404);
  }

  const customerId = order.user?._id || order.user;
  const shortOrderId = order._id.toString().slice(-6).toUpperCase();
  const meta = STATUS_NOTIFICATION_MAP[status];
  if (customerId && meta) {
    orderSubject.notifyObservers(`Đơn hàng ${order._id} chuyển sang trạng thái ${status}`, {
      userId: customerId,
      orderId: order._id,
      title: meta.title,
      customerMessage: meta.buildMessage(shortOrderId),
      type: status,
    });
  }

  return attachOrderComputedFields(order);
};

module.exports = {
  createOrder,
  getMyOrders,
  getAllOrders,
  updateOrderStatus,
};
