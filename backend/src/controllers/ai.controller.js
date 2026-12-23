const asyncHandler = require('../utils/asyncHandler');
const aiService = require('../services/ai.service');

const chat = asyncHandler(async (req, res) => {
  const result = await aiService.chatWithAssistant({
    message: req.body.message,
    history: req.body.history,
    user: req.user || null,
  });

  res.json({
    success: true,
    message: 'Phản hồi từ trợ lý AI thành công.',
    data: result,
  });
});

const getStatus = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    message: 'Lấy trạng thái AI Chatbot thành công.',
    data: {
      configured: aiService.isGeminiConfigured(),
      model: (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim(),
    },
  });
});

module.exports = {
  chat,
  getStatus,
};
