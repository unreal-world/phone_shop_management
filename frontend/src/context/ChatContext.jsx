import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import chatApi from '../api/chatApi';
import { useAuth } from './AuthContext';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

const ChatContext = createContext(null);

export function ChatProvider({ children }) {
  const { token, user, isAuthenticated, isManager } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const socketRef = useRef(null);

  const refreshUnreadCount = useCallback(async () => {
    if (!isAuthenticated) {
      setUnreadChatCount(0);
      return;
    }
    try {
      const res = await chatApi.getUnreadSummary();
      setUnreadChatCount(res.data?.data?.unreadCount || 0);
    } catch {
      // Ignore transient errors
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setSocket(null);
      setConnected(false);
      setUnreadChatCount(0);
      return;
    }

    refreshUnreadCount();

    const sock = io(API_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1500,
      reconnectionDelayMax: 8000,
    });

    socketRef.current = sock;
    setSocket(sock);

    sock.on('connect', () => {
      setConnected(true);
      refreshUnreadCount();
    });

    sock.on('disconnect', () => {
      setConnected(false);
    });

    sock.on('chat:message', ({ conversation, message }) => {
      if (!conversation || !message) return;
      if (isManager) {
        if (message.senderRole === 'CUSTOMER') {
          refreshUnreadCount();
        } else {
          refreshUnreadCount();
        }
      } else {
        setUnreadChatCount(conversation.unreadByCustomer || 0);
      }
    });

    sock.on('chat:conversation_updated', ({ conversation }) => {
      if (!conversation) return;
      if (isManager) {
        refreshUnreadCount();
      } else {
        setUnreadChatCount(conversation.unreadByCustomer || 0);
      }
    });

    return () => {
      sock.disconnect();
      socketRef.current = null;
      setSocket(null);
      setConnected(false);
    };
  }, [isAuthenticated, token, isManager, user?._id, refreshUnreadCount]);

  const sendMessage = useCallback(async ({ conversationId, content }) => {
    const clean = (content || '').trim();
    if (!clean) {
      throw new Error('Nội dung tin nhắn không được để trống!');
    }

    const activeSocket = socketRef.current;
    if (activeSocket && activeSocket.connected) {
      return new Promise((resolve, reject) => {
        activeSocket.emit('chat:send', { conversationId, content: clean }, (ack) => {
          if (ack?.success) {
            resolve(ack.data);
          } else {
            reject(new Error(ack?.message || 'Không thể gửi tin nhắn.'));
          }
        });
      });
    }

    // Fallback qua REST API nếu WebSocket đang kết nối lại (ví dụ Render cold start)
    const res = await chatApi.sendMessage({ conversationId, content: clean });
    return res.data?.data;
  }, []);

  const markAsRead = useCallback(async (conversationId) => {
    const activeSocket = socketRef.current;
    if (activeSocket && activeSocket.connected) {
      return new Promise((resolve) => {
        activeSocket.emit('chat:read', { conversationId }, (ack) => {
          resolve(ack?.data?.conversation || null);
        });
      });
    }

    if (!conversationId) return null;
    try {
      const res = await chatApi.markConversationRead(conversationId);
      return res.data?.data?.conversation || null;
    } catch {
      return null;
    }
  }, []);

  const emitTyping = useCallback((payload) => {
    const activeSocket = socketRef.current;
    if (activeSocket && activeSocket.connected) {
      activeSocket.emit('chat:typing', payload);
    }
  }, []);

  return (
    <ChatContext.Provider
      value={{
        socket,
        connected,
        unreadChatCount,
        setUnreadChatCount,
        refreshUnreadCount,
        sendMessage,
        markAsRead,
        emitTyping,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) {
    throw new Error('useChat must be used within ChatProvider');
  }
  return ctx;
}
