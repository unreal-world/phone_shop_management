const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const AppError = require('../utils/AppError');
const { isNonEmpty, isValidObjectId } = require('../utils/validators');

const isManagerRole = (role) => role === 'ADMIN' || role === 'STAFF';

const getMyConversation = async (customerId) => {
  const conversation = await Conversation.findOne({ customer: customerId }).populate(
    'customer',
    'username fullName email phoneNumber'
  );

  if (!conversation) {
    return { conversation: null, messages: [] };
  }

  const messages = await Message.find({ conversation: conversation._id })
    .sort({ createdAt: 1 })
    .limit(200)
    .populate('sender', 'username fullName role');

  return { conversation, messages };
};

const getAllConversations = async ({ keyword } = {}) => {
  const list = await Conversation.find()
    .sort({ lastMessageAt: -1 })
    .populate('customer', 'username fullName email phoneNumber');

  const kw = isNonEmpty(keyword) ? keyword.trim().toLowerCase() : '';
  const filtered = list.filter((conv) => {
    if (!conv.customer) return false;
    if (!kw) return true;
    const fullName = (conv.customer.fullName || '').toLowerCase();
    const username = (conv.customer.username || '').toLowerCase();
    const email = (conv.customer.email || '').toLowerCase();
    const phone = (conv.customer.phoneNumber || '').toLowerCase();
    return (
      fullName.includes(kw) ||
      username.includes(kw) ||
      email.includes(kw) ||
      phone.includes(kw)
    );
  });

  const totalUnread = list.reduce((sum, conv) => sum + (conv.unreadByStaff || 0), 0);

  return {
    conversations: filtered,
    totalUnread,
  };
};

const getConversationMessages = async (conversationId, user) => {
  if (!isValidObjectId(conversationId)) {
    throw new AppError('ID cuộc hội thoại không hợp lệ!', 400);
  }

  const conversation = await Conversation.findById(conversationId).populate(
    'customer',
    'username fullName email phoneNumber'
  );
  if (!conversation) {
    throw new AppError('Không tìm thấy cuộc hội thoại!', 404);
  }

  if (!isManagerRole(user.role) && conversation.customer._id.toString() !== user._id.toString()) {
    throw new AppError('Bạn không có quyền xem cuộc hội thoại này.', 403);
  }

  const messages = await Message.find({ conversation: conversation._id })
    .sort({ createdAt: 1 })
    .limit(200)
    .populate('sender', 'username fullName role');

  return { conversation, messages };
};

const sendMessage = async ({ user, conversationId, content }) => {
  if (!isNonEmpty(content)) {
    throw new AppError('Nội dung tin nhắn không được để trống!', 400);
  }

  const cleanContent = content.trim().slice(0, 2000);
  let conversation = null;

  if (user.role === 'CUSTOMER') {
    conversation = await Conversation.findOne({ customer: user._id });
    if (!conversation) {
      conversation = await Conversation.create({
        customer: user._id,
        lastMessage: cleanContent,
        lastSenderRole: 'CUSTOMER',
        lastMessageAt: new Date(),
        unreadByCustomer: 0,
        unreadByStaff: 0,
      });
    }
  } else if (isManagerRole(user.role)) {
    if (!isValidObjectId(conversationId)) {
      throw new AppError('ID cuộc hội thoại không hợp lệ!', 400);
    }
    conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      throw new AppError('Không tìm thấy cuộc hội thoại!', 404);
    }
  } else {
    throw new AppError('Bạn không có quyền gửi tin nhắn.', 403);
  }

  const message = await Message.create({
    conversation: conversation._id,
    sender: user._id,
    senderRole: user.role,
    content: cleanContent,
  });

  conversation.lastMessage = cleanContent;
  conversation.lastSenderRole = user.role;
  conversation.lastMessageAt = message.createdAt || new Date();

  if (user.role === 'CUSTOMER') {
    conversation.unreadByStaff = (conversation.unreadByStaff || 0) + 1;
    conversation.unreadByCustomer = 0;
  } else {
    conversation.unreadByCustomer = (conversation.unreadByCustomer || 0) + 1;
    conversation.unreadByStaff = 0;
  }

  await conversation.save();

  await Promise.all([
    message.populate('sender', 'username fullName role'),
    conversation.populate('customer', 'username fullName email phoneNumber'),
  ]);

  return { conversation, message };
};

const markConversationRead = async (conversationId, user) => {
  let conversation = null;

  if (user.role === 'CUSTOMER') {
    conversation = conversationId && isValidObjectId(conversationId)
      ? await Conversation.findOne({ _id: conversationId, customer: user._id })
      : await Conversation.findOne({ customer: user._id });
  } else if (isManagerRole(user.role)) {
    if (!isValidObjectId(conversationId)) {
      throw new AppError('ID cuộc hội thoại không hợp lệ!', 400);
    }
    conversation = await Conversation.findById(conversationId);
  }

  if (!conversation) {
    return null;
  }

  if (user.role === 'CUSTOMER') {
    if (conversation.unreadByCustomer > 0) {
      conversation.unreadByCustomer = 0;
      await conversation.save();
    }
  } else if (isManagerRole(user.role)) {
    if (conversation.unreadByStaff > 0) {
      conversation.unreadByStaff = 0;
      await conversation.save();
    }
  }

  await conversation.populate('customer', 'username fullName email phoneNumber');
  return conversation;
};

const getUnreadSummary = async (user) => {
  if (user.role === 'CUSTOMER') {
    const conv = await Conversation.findOne({ customer: user._id }).select('unreadByCustomer');
    return { unreadCount: conv?.unreadByCustomer || 0 };
  }

  if (isManagerRole(user.role)) {
    const agg = await Conversation.aggregate([
      { $group: { _id: null, total: { $sum: '$unreadByStaff' } } },
    ]);
    return { unreadCount: agg[0]?.total || 0 };
  }

  return { unreadCount: 0 };
};

module.exports = {
  getMyConversation,
  getAllConversations,
  getConversationMessages,
  sendMessage,
  markConversationRead,
  getUnreadSummary,
};
