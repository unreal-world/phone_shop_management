import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../../components/Header';
import Alert from '../../components/Alert';
import chatApi from '../../api/chatApi';
import { useChat } from '../../context/ChatContext';
import { formatDate, getErrorMessage } from '../../utils/format';

const formatShortTime = (dateInput) => {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const isToday =
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear();
  if (isToday) {
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
};

export default function AdminChatPage() {
  const { socket, sendMessage, markAsRead, emitTyping, refreshUnreadCount } = useChat();

  const [conversations, setConversations] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [searchInput, setSearchInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [replyInput, setReplyInput] = useState('');

  const [loadingList, setLoadingList] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [typingCustomerMap, setTypingCustomerMap] = useState({});

  const selectedIdRef = useRef(selectedId);
  const messagesEndRef = useRef(null);
  const typingTimerRef = useRef(null);
  const hasLoadedListRef = useRef(false);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    });
  }, []);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === keyword) return;
    const timer = setTimeout(() => setKeyword(trimmed), 200);
    return () => clearTimeout(timer);
  }, [searchInput, keyword]);

  const fetchConversations = useCallback(async () => {
    if (!hasLoadedListRef.current) setLoadingList(true);
    try {
      const params = keyword ? { keyword } : {};
      const res = await chatApi.getConversations(params);
      const list = res.data?.data?.conversations || [];
      setConversations(list);
      hasLoadedListRef.current = true;
      setSelectedId((prev) => {
        if (prev && list.some((c) => c._id === prev)) return prev;
        return list.length > 0 ? list[0]._id : null;
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Không thể tải danh sách hội thoại.'));
    } finally {
      setLoadingList(false);
    }
  }, [keyword]);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  useEffect(() => {
    if (!selectedId) {
      setMessages([]);
      return;
    }

    let active = true;
    setLoadingMsgs(true);
    chatApi
      .getConversationMessages(selectedId)
      .then(async (res) => {
        if (!active) return;
        const data = res.data?.data;
        setMessages(data?.messages || []);
        scrollToBottom();
        if (data?.conversation?.unreadByStaff > 0) {
          const updated = await markAsRead(selectedId);
          if (updated && active) {
            setConversations((prev) =>
              prev.map((c) => (c._id === updated._id ? updated : c))
            );
            refreshUnreadCount();
          }
        }
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Không thể tải tin nhắn.'));
      })
      .finally(() => {
        if (active) setLoadingMsgs(false);
      });

    return () => {
      active = false;
    };
  }, [selectedId, markAsRead, refreshUnreadCount, scrollToBottom]);

  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = ({ conversation, message }) => {
      if (!conversation || !message) return;

      setConversations((prev) => {
        const rest = prev.filter((c) => c._id !== conversation._id);
        return [conversation, ...rest];
      });

      if (selectedIdRef.current === conversation._id) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === message._id)) return prev;
          return [...prev, message];
        });
        setTypingCustomerMap((prev) => ({ ...prev, [conversation._id]: '' }));
        scrollToBottom();

        if (message.senderRole === 'CUSTOMER') {
          markAsRead(conversation._id).then((updated) => {
            if (updated) {
              setConversations((prev) =>
                prev.map((c) => (c._id === updated._id ? updated : c))
              );
              refreshUnreadCount();
            }
          });
        }
      }
    };

    const handleConvUpdated = ({ conversation }) => {
      if (!conversation) return;
      setConversations((prev) =>
        prev.map((c) => (c._id === conversation._id ? conversation : c))
      );
    };

    const handleTyping = ({ conversationId, senderName, senderRole, isTyping }) => {
      if (!conversationId || senderRole !== 'CUSTOMER') return;
      setTypingCustomerMap((prev) => ({
        ...prev,
        [conversationId]: isTyping ? `${senderName || 'Khách hàng'} đang nhập...` : '',
      }));
    };

    socket.on('chat:message', handleNewMessage);
    socket.on('chat:conversation_updated', handleConvUpdated);
    socket.on('chat:typing', handleTyping);

    return () => {
      socket.off('chat:message', handleNewMessage);
      socket.off('chat:conversation_updated', handleConvUpdated);
      socket.off('chat:typing', handleTyping);
    };
  }, [socket, markAsRead, refreshUnreadCount, scrollToBottom]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    };
  }, []);

  const selectedConversation = conversations.find((c) => c._id === selectedId) || null;
  const selectedCustomer = selectedConversation?.customer || null;

  const handleReplyChange = (e) => {
    const val = e.target.value;
    setReplyInput(val);

    if (selectedConversation && selectedCustomer) {
      emitTyping({
        conversationId: selectedConversation._id,
        customerId: selectedCustomer._id,
        isTyping: val.trim().length > 0,
      });
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => {
        emitTyping({
          conversationId: selectedConversation._id,
          customerId: selectedCustomer._id,
          isTyping: false,
        });
      }, 1500);
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    const content = replyInput.trim();
    if (!content || !selectedConversation || sending) return;

    setSending(true);
    setError('');
    setReplyInput('');

    if (selectedCustomer) {
      emitTyping({
        conversationId: selectedConversation._id,
        customerId: selectedCustomer._id,
        isTyping: false,
      });
    }

    try {
      const result = await sendMessage({
        conversationId: selectedConversation._id,
        content,
      });
      if (result?.conversation) {
        setConversations((prev) => {
          const rest = prev.filter((c) => c._id !== result.conversation._id);
          return [result.conversation, ...rest];
        });
      }
      if (result?.message) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === result.message._id)) return prev;
          return [...prev, result.message];
        });
      }
      scrollToBottom();
    } catch (err) {
      setReplyInput(content);
      setError(getErrorMessage(err, 'Không thể gửi tin nhắn.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="app-shell">
      <Header />

      <main className="page-container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Tin nhắn hỗ trợ khách hàng</h1>
            <p className="page-subtitle">
              Trao đổi trực tiếp realtime với khách hàng về sản phẩm và đơn hàng
            </p>
          </div>
          <Link to="/" className="back-link">
            ← Quay lại trang chủ
          </Link>
        </div>

        <Alert type="error" message={error} onClose={() => setError('')} />

        <div className="inbox-shell">
          <aside className="inbox-sidebar" aria-label="Danh sách khách hàng nhắn tin">
            <div className="inbox-sidebar-head">
              <div className="search-input-wrap">
                <span className="search-input-icon" aria-hidden="true">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </span>
                <input
                  type="text"
                  className="form-input"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Tìm khách hàng..."
                />
                {searchInput && (
                  <button
                    type="button"
                    className="search-clear-btn"
                    onClick={() => setSearchInput('')}
                    aria-label="Xóa từ khóa"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>

            <div className="inbox-list">
              {loadingList ? (
                <div className="notif-empty">Đang tải hội thoại...</div>
              ) : conversations.length === 0 ? (
                <div className="notif-empty">
                  <span>
                    {keyword ? 'Không tìm thấy khách hàng phù hợp.' : 'Chưa có cuộc hội thoại nào.'}
                  </span>
                </div>
              ) : (
                conversations.map((conv) => {
                  const cust = conv.customer;
                  const name = cust?.fullName?.trim() || cust?.username || 'Khách hàng';
                  const initial = name.charAt(0).toUpperCase();
                  const isActive = conv._id === selectedId;
                  const hasUnread = (conv.unreadByStaff || 0) > 0;

                  return (
                    <button
                      key={conv._id}
                      type="button"
                      className={`inbox-conv-item${isActive ? ' inbox-conv-item--active' : ''}`}
                      onClick={() => setSelectedId(conv._id)}
                    >
                      <span className="customer-avatar">{initial}</span>
                      <div className="inbox-conv-info">
                        <div className="inbox-conv-top">
                          <span className="inbox-conv-name">{name}</span>
                          <span className="inbox-conv-time">
                            {formatShortTime(conv.lastMessageAt)}
                          </span>
                        </div>
                        <div className="inbox-conv-bottom">
                          <span
                            className={`inbox-conv-preview${
                              hasUnread ? ' inbox-conv-preview--unread' : ''
                            }`}
                          >
                            {conv.lastSenderRole && conv.lastSenderRole !== 'CUSTOMER'
                              ? 'Bạn: '
                              : ''}
                            {conv.lastMessage || 'Chưa có tin nhắn'}
                          </span>
                          {hasUnread && (
                            <span className="inbox-unread-dot">
                              {conv.unreadByStaff > 9 ? '9+' : conv.unreadByStaff}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          <section className="inbox-chat-pane" aria-label="Khung trò chuyện">
            {!selectedConversation ? (
              <div className="inbox-placeholder">
                <div className="empty-state-icon" style={{ margin: '0 auto' }}>
                  <svg
                    width="26"
                    height="26"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                </div>
                <h3>Chọn một cuộc hội thoại</h3>
                <p>Tin nhắn của khách hàng sẽ tự động xuất hiện realtime tại đây.</p>
              </div>
            ) : (
              <>
                <header className="inbox-chat-head">
                  <div className="inbox-chat-customer">
                    <span className="customer-avatar">
                      {(selectedCustomer?.fullName?.trim() || selectedCustomer?.username || 'K')
                        .charAt(0)
                        .toUpperCase()}
                    </span>
                    <div>
                      <h3>
                        {selectedCustomer?.fullName?.trim() || selectedCustomer?.username}
                        <span className="customer-group-handle">
                          @{selectedCustomer?.username}
                        </span>
                      </h3>
                      <p>
                        {selectedCustomer?.email || 'Chưa có email'} ·{' '}
                        {selectedCustomer?.phoneNumber || 'Chưa có SĐT'}
                      </p>
                    </div>
                  </div>
                </header>

                <div className="inbox-messages">
                  {loadingMsgs ? (
                    <div className="chat-empty-state">Đang tải lịch sử tin nhắn...</div>
                  ) : messages.length === 0 ? (
                    <div className="chat-empty-state">Chưa có tin nhắn nào trong hội thoại này.</div>
                  ) : (
                    messages.map((msg) => {
                      const isMine = msg.senderRole !== 'CUSTOMER';
                      const senderName =
                        msg.sender?.fullName?.trim() || msg.sender?.username || 'Người dùng';
                      return (
                        <div
                          key={msg._id}
                          className={`chat-bubble-row${isMine ? ' chat-bubble-row--mine' : ''}`}
                        >
                          {isMine && (
                            <div className="chat-sender-label">
                              {senderName}
                              <span className="chat-sender-role">
                                {msg.senderRole === 'ADMIN' ? 'Admin' : 'NV'}
                              </span>
                            </div>
                          )}
                          <div className={`chat-bubble${isMine ? ' chat-bubble--mine' : ''}`}>
                            <p>{msg.content}</p>
                            <span className="chat-bubble-time">{formatDate(msg.createdAt)}</span>
                          </div>
                        </div>
                      );
                    })
                  )}

                  {typingCustomerMap[selectedConversation._id] && (
                    <div className="chat-typing-indicator">
                      {typingCustomerMap[selectedConversation._id]}
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                <form onSubmit={handleSendReply} className="inbox-reply-form">
                  <input
                    type="text"
                    className="form-input chat-widget-input"
                    placeholder={`Trả lời ${
                      selectedCustomer?.fullName?.trim() || selectedCustomer?.username
                    }...`}
                    value={replyInput}
                    onChange={handleReplyChange}
                    maxLength={2000}
                  />
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={!replyInput.trim() || sending}
                  >
                    Gửi
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
