import { useCallback, useEffect, useRef, useState } from 'react';
import chatApi from '../api/chatApi';
import { useAuth } from '../context/AuthContext';
import { useChat } from '../context/ChatContext';

const formatTime = (dateInput) => {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function CustomerChatWidget() {
  const { user, isAuthenticated, isManager } = useAuth();
  const {
    socket,
    connected,
    unreadChatCount,
    setUnreadChatCount,
    sendMessage,
    markAsRead,
    emitTyping,
  } = useChat();

  const [open, setOpen] = useState(false);
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [staffTyping, setStaffTyping] = useState('');

  const messagesEndRef = useRef(null);
  const typingTimerRef = useRef(null);
  const openRef = useRef(open);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    });
  }, []);

  const loadConversation = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await chatApi.getMyConversation();
      const data = res.data?.data;
      setConversation(data?.conversation || null);
      setMessages(data?.messages || []);
      if (data?.conversation?._id && data.conversation.unreadByCustomer > 0) {
        await markAsRead(data.conversation._id);
        setUnreadChatCount(0);
      }
      scrollToBottom();
    } catch {
      setError('Không thể tải lịch sử trò chuyện.');
    } finally {
      setLoading(false);
    }
  }, [markAsRead, setUnreadChatCount, scrollToBottom]);

  useEffect(() => {
    if (open && isAuthenticated && !isManager) {
      loadConversation();
    }
  }, [open, isAuthenticated, isManager, loadConversation]);

  useEffect(() => {
    if (!socket || !isAuthenticated || isManager) return;

    const handleNewMessage = ({ conversation: conv, message }) => {
      if (!conv || !message) return;
      setConversation(conv);
      setMessages((prev) => {
        if (prev.some((m) => m._id === message._id)) return prev;
        return [...prev, message];
      });
      setStaffTyping('');

      if (openRef.current) {
        scrollToBottom();
        if (message.senderRole !== 'CUSTOMER') {
          markAsRead(conv._id);
          setUnreadChatCount(0);
        }
      }
    };

    const handleTyping = ({ senderName, isTyping }) => {
      setStaffTyping(isTyping ? `${senderName || 'Nhân viên'} đang nhập...` : '');
    };

    socket.on('chat:message', handleNewMessage);
    socket.on('chat:typing', handleTyping);

    return () => {
      socket.off('chat:message', handleNewMessage);
      socket.off('chat:typing', handleTyping);
    };
  }, [socket, isAuthenticated, isManager, markAsRead, setUnreadChatCount, scrollToBottom]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    };
  }, []);

  if (!isAuthenticated || isManager) {
    return null;
  }

  const handleInputChange = (e) => {
    const val = e.target.value;
    setInput(val);

    emitTyping({ conversationId: conversation?._id || null, isTyping: val.trim().length > 0 });
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      emitTyping({ conversationId: conversation?._id || null, isTyping: false });
    }, 1500);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const content = input.trim();
    if (!content || sending) return;

    setSending(true);
    setError('');
    setInput('');
    emitTyping({ conversationId: conversation?._id || null, isTyping: false });

    try {
      const result = await sendMessage({
        conversationId: conversation?._id,
        content,
      });
      if (result?.conversation) setConversation(result.conversation);
      if (result?.message) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === result.message._id)) return prev;
          return [...prev, result.message];
        });
      }
      scrollToBottom();
    } catch (err) {
      setInput(content);
      setError(err?.message || 'Không thể gửi tin nhắn, vui lòng thử lại.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="chat-widget-root">
      {open && (
        <section className="chat-widget-window" aria-label="Hỗ trợ trực tuyến">
          <header className="chat-widget-header">
            <div className="chat-widget-header-info">
              <span className="chat-widget-avatar" aria-hidden="true">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              </span>
              <div>
                <h4>Hỗ trợ PhoneStore</h4>
                <span className="chat-widget-status">
                  <span
                    className={`chat-status-dot${connected ? ' chat-status-dot--online' : ''}`}
                  />
                  {connected ? 'Nhân viên sẵn sàng hỗ trợ' : 'Đang kết nối...'}
                </span>
              </div>
            </div>
            <button
              type="button"
              className="chat-widget-close"
              onClick={() => setOpen(false)}
              aria-label="Đóng khung chat"
            >
              ×
            </button>
          </header>

          <div className="chat-widget-body">
            {error && <div className="chat-inline-error">{error}</div>}

            {loading && messages.length === 0 ? (
              <div className="chat-empty-state">Đang tải tin nhắn...</div>
            ) : messages.length === 0 ? (
              <div className="chat-empty-state">
                <p>
                  Xin chào <strong>{user?.fullName?.trim() || user?.username}</strong>!
                </p>
                <span>Hãy nhắn cho nhân viên PhoneStore nếu bạn cần tư vấn sản phẩm hoặc đơn hàng.</span>
              </div>
            ) : (
              messages.map((msg) => {
                const isMine = msg.senderRole === 'CUSTOMER';
                const senderName = msg.sender?.fullName?.trim() || msg.sender?.username || 'Hỗ trợ';
                return (
                  <div
                    key={msg._id}
                    className={`chat-bubble-row${isMine ? ' chat-bubble-row--mine' : ''}`}
                  >
                    {!isMine && (
                      <div className="chat-sender-label">
                        {senderName}
                        <span className="chat-sender-role">
                          {msg.senderRole === 'ADMIN' ? 'Admin' : 'NV'}
                        </span>
                      </div>
                    )}
                    <div className={`chat-bubble${isMine ? ' chat-bubble--mine' : ''}`}>
                      <p>{msg.content}</p>
                      <span className="chat-bubble-time">{formatTime(msg.createdAt)}</span>
                    </div>
                  </div>
                );
              })
            )}

            {staffTyping && <div className="chat-typing-indicator">{staffTyping}</div>}
            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={handleSubmit} className="chat-widget-form">
            <input
              type="text"
              className="form-input chat-widget-input"
              placeholder="Nhập tin nhắn cần hỗ trợ..."
              value={input}
              onChange={handleInputChange}
              maxLength={2000}
            />
            <button
              type="submit"
              className="btn btn-primary chat-send-btn"
              disabled={!input.trim() || sending}
              aria-label="Gửi tin nhắn"
            >
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className={`chat-fab-btn${open ? ' chat-fab-btn--open' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Đóng chat hỗ trợ' : 'Mở chat hỗ trợ'}
        title="Chat với nhân viên hỗ trợ"
      >
        {open ? (
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        ) : (
          <svg
            width="23"
            height="23"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
        )}
        {!open && unreadChatCount > 0 && (
          <span className="chat-fab-badge">
            {unreadChatCount > 9 ? '9+' : unreadChatCount}
          </span>
        )}
      </button>
    </div>
  );
}
