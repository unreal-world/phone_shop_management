const mongoose = require('mongoose');

const ORDER_STATUS = ['PROCESSING', 'DELIVERING', 'DELIVERED', 'CANCELLED'];

const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
  },
  unitPrice: {
    type: Number,
    required: true,
  },
  totalPrice: {
    type: Number,
    required: true,
  },
});

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    orderDate: {
      type: Date,
      default: Date.now,
    },
    orderStatus: {
      type: String,
      enum: ORDER_STATUS,
      default: 'PROCESSING',
      required: true,
    },
    address: {
      city: { type: String, trim: true, default: '' },
      ward: { type: String, trim: true, default: '' },
      street: { type: String, trim: true, default: '' },
      houseNumber: { type: String, trim: true, default: '' },
    },
    receiver: {
      type: String,
      required: true,
      trim: true,
    },
    phoneNumber: {
      type: String,
      required: true,
      trim: true,
    },
    items: {
      type: [orderItemSchema],
      default: [],
    },
    discount: {
      type: Number,
      default: 0,
    },
    finalTotal: {
      type: Number,
      default: 0,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    versionKey: false,
  }
);

orderSchema.index({ user: 1, orderDate: -1 });
orderSchema.index({ orderStatus: 1 });

const Order = mongoose.model('Order', orderSchema);
Order.ORDER_STATUS = ORDER_STATUS;

module.exports = Order;
