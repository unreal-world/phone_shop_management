const express = require('express');
const aiController = require('../controllers/ai.controller');
const { optionalAuth } = require('../middlewares/auth');

const router = express.Router();

router.get('/status', aiController.getStatus);
router.post('/chat', optionalAuth, aiController.chat);

module.exports = router;
