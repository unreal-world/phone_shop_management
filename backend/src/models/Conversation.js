const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    lastMessage: {
      type: String,
      trim: true,
      default: '',
    },
    lastSenderRole: {
      type: String,
      enum: ['CUSTOMER', 'STAFF', 'ADMIN', ''],
      default: '',
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    unreadByCustomer: {
      type: Number,
      default: 0,
      min: 0,
    },
    unreadByStaff: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

module.exports = mongoose.model('Conversation', conversationSchema);
