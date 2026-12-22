const express = require('express');
const chatController = require('../controllers/chat.controller');
const { verifyToken } = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');

const router = express.Router();

router.use(verifyToken);

router.get('/my', authorize('CUSTOMER'), chatController.getMyConversation);
router.get('/unread', chatController.getUnreadSummary);
router.get('/conversations', authorize('ADMIN', 'STAFF'), chatController.getAllConversations);
router.get('/conversations/:id/messages', chatController.getConversationMessages);
router.post('/messages', chatController.sendMessage);
router.patch('/conversations/:id/read', chatController.markConversationRead);

module.exports = router;
