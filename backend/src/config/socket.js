const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const chatService = require('../services/chat.service');

const getAllowedOrigins = () => {
  const raw = process.env.CLIENT_URL || 'http://localhost:5173';
  return raw
    .split(',')
    .map((u) => u.trim().replace(/\/+$/, ''))
    .filter(Boolean);
};

const initSocket = (httpServer, app) => {
  const allowedOrigins = getAllowedOrigins();

  const io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const normalized = origin.replace(/\/+$/, '');
        if (allowedOrigins.includes(normalized)) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace(/^Bearer\s+/i, '').trim();

      if (!token) {
        return next(new Error('Vui lòng đăng nhập để kết nối chat.'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (!user || user.isActive === false) {
        return next(new Error('Tài khoản không hợp lệ hoặc đã bị khóa.'));
      }

      socket.user = user;
      return next();
    } catch {
      return next(new Error('Phiên đăng nhập không hợp lệ hoặc đã hết hạn.'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.user;
    const userId = user._id.toString();

    socket.join(`user:${userId}`);
    if (user.role === 'ADMIN' || user.role === 'STAFF') {
      socket.join('staff_room');
    }

    socket.on('chat:send', async (payload = {}, callback) => {
      try {
        const result = await chatService.sendMessage({
          user,
          conversationId: payload.conversationId,
          content: payload.content,
        });

        const customerId =
          result.conversation.customer?._id?.toString() ||
          result.conversation.customer?.toString();

        const eventData = {
          conversation: result.conversation,
          message: result.message,
        };

        if (customerId) {
          io.to(`user:${customerId}`).emit('chat:message', eventData);
        }
        io.to('staff_room').emit('chat:message', eventData);

        if (typeof callback === 'function') {
          callback({ success: true, data: eventData });
        }
      } catch (err) {
        if (typeof callback === 'function') {
          callback({ success: false, message: err.message || 'Không thể gửi tin nhắn.' });
        }
      }
    });

    socket.on('chat:read', async (payload = {}, callback) => {
      try {
        const conversation = await chatService.markConversationRead(payload.conversationId, user);
        if (conversation) {
          const customerId =
            conversation.customer?._id?.toString() || conversation.customer?.toString();
          const eventData = { conversation };
          if (customerId) {
            io.to(`user:${customerId}`).emit('chat:conversation_updated', eventData);
          }
          io.to('staff_room').emit('chat:conversation_updated', eventData);
        }
        if (typeof callback === 'function') {
          callback({ success: true, data: { conversation } });
        }
      } catch (err) {
        if (typeof callback === 'function') {
          callback({ success: false, message: err.message || 'Không thể cập nhật trạng thái đọc.' });
        }
      }
    });

    socket.on('chat:typing', (payload = {}) => {
      const senderName = user.fullName?.trim() || user.username;
      const typingData = {
        conversationId: payload.conversationId || null,
        senderId: userId,
        senderName,
        senderRole: user.role,
        isTyping: Boolean(payload.isTyping),
      };

      if (user.role === 'CUSTOMER') {
        socket.to('staff_room').emit('chat:typing', typingData);
      } else if (payload.customerId) {
        socket.to(`user:${payload.customerId}`).emit('chat:typing', typingData);
      }
    });
  });

  if (app) {
    app.set('io', io);
  }

  return io;
};

module.exports = {
  initSocket,
  getAllowedOrigins,
};
