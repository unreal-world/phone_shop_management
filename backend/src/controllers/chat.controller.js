const asyncHandler = require('../utils/asyncHandler');
const chatService = require('../services/chat.service');

const emitMessageEvent = (io, conversation, message) => {
  if (!io || !conversation) return;
  const customerId = conversation.customer?._id?.toString() || conversation.customer?.toString();
  const payload = { conversation, message };
  if (customerId) {
    io.to(`user:${customerId}`).emit('chat:message', payload);
  }
  io.to('staff_room').emit('chat:message', payload);
};

const emitConversationUpdated = (io, conversation) => {
  if (!io || !conversation) return;
  const customerId = conversation.customer?._id?.toString() || conversation.customer?.toString();
  const payload = { conversation };
  if (customerId) {
    io.to(`user:${customerId}`).emit('chat:conversation_updated', payload);
  }
  io.to('staff_room').emit('chat:conversation_updated', payload);
};

const getMyConversation = asyncHandler(async (req, res) => {
  const data = await chatService.getMyConversation(req.user._id);
  res.json({
    success: true,
    message: 'Lấy hội thoại thành công.',
    data,
  });
});

const getAllConversations = asyncHandler(async (req, res) => {
  const data = await chatService.getAllConversations({ keyword: req.query.keyword });
  res.json({
    success: true,
    message: 'Lấy danh sách hội thoại thành công.',
    data,
  });
});

const getConversationMessages = asyncHandler(async (req, res) => {
  const data = await chatService.getConversationMessages(req.params.id, req.user);
  res.json({
    success: true,
    message: 'Lấy tin nhắn thành công.',
    data,
  });
});

const sendMessage = asyncHandler(async (req, res) => {
  const result = await chatService.sendMessage({
    user: req.user,
    conversationId: req.body.conversationId,
    content: req.body.content,
  });

  emitMessageEvent(req.app.get('io'), result.conversation, result.message);

  res.status(201).json({
    success: true,
    message: 'Gửi tin nhắn thành công.',
    data: result,
  });
});

const markConversationRead = asyncHandler(async (req, res) => {
  const conversation = await chatService.markConversationRead(req.params.id, req.user);

  if (conversation) {
    emitConversationUpdated(req.app.get('io'), conversation);
  }

  res.json({
    success: true,
    message: 'Đã đánh dấu đã đọc.',
    data: { conversation },
  });
});

const getUnreadSummary = asyncHandler(async (req, res) => {
  const data = await chatService.getUnreadSummary(req.user);
  res.json({
    success: true,
    message: 'Lấy số tin nhắn chưa đọc thành công.',
    data,
  });
});

module.exports = {
  getMyConversation,
  getAllConversations,
  getConversationMessages,
  sendMessage,
  markConversationRead,
  getUnreadSummary,
};
