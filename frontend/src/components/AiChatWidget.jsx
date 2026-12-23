import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import aiApi from '../api/aiApi';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatVND, getImageUrl, getErrorMessage } from '../utils/format';

const QUICK_PROMPTS_GUEST = [
  'Điện thoại nào dưới 10 triệu?',
  'Chính sách bảo hành ra sao?',
  'Hiện có mã giảm giá nào?',
  'Tư vấn máy từ 15 đến 30 triệu',
];

const QUICK_PROMPTS_CUSTOMER = [
  'Điện thoại nào dưới 10 triệu?',
  'Chính sách bảo hành ra sao?',
  'Hiện có mã giảm giá nào?',
  'Kiểm tra đơn hàng gần nhất của tôi',
];

const INITIAL_WELCOME = {
  id: 'welcome',
  role: 'model',
  text: 'Xin chào! Mình là **Trợ lý AI PhoneStore**. Bạn có thể hỏi mình tư vấn điện thoại theo tầm giá, hãng, tồn kho, mã giảm giá hoặc chính sách bảo hành – giao hàng nhé!',
  products: [],
};

// Render bold (**text**) and line breaks safely without dangerouslySetInnerHTML
function FormattedText({ text }) {
  const lines = String(text || '').split('\n');
  return (
    <div className="ai-text-blocks">
      {lines.map((line, lineIdx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={lineIdx} className="ai-line-gap" />;

        const isBullet = /^[-*•]\s+/.test(trimmed);
        const content = isBullet ? trimmed.replace(/^[-*•]\s+/, '') : trimmed;
        const parts = content.split(/(\*\*[^*]+\*\*)/g);

        const rendered = parts.map((part, i) => {
          if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
            return <strong key={i}>{part.slice(2, -2)}</strong>;
          }
          return <span key={i}>{part}</span>;
        });

        if (isBullet) {
          return (
            <div key={lineIdx} className="ai-bullet-line">
              <span className="ai-bullet-dot">•</span>
              <span>{rendered}</span>
            </div>
          );
        }

        return (
          <p key={lineIdx} className="ai-paragraph">
            {rendered}
          </p>
        );
      })}
    </div>
  );
}

export default function AiChatWidget({ open, onClose, onSwitchToStaff }) {
  const { isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();

  const [messages, setMessages] = useState([INITIAL_WELCOME]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [cartNotice, setCartNotice] = useState('');
  const [addingId, setAddingId] = useState('');

  const messagesEndRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    });
  }, []);

  useEffect(() => {
    if (open) {
      scrollToBottom();
    }
  }, [open, messages, thinking, scrollToBottom]);

  useEffect(() => {
    if (!cartNotice) return;
    const timer = setTimeout(() => setCartNotice(''), 3000);
    return () => clearTimeout(timer);
  }, [cartNotice]);

  if (!open) return null;

  const quickPrompts = isAuthenticated ? QUICK_PROMPTS_CUSTOMER : QUICK_PROMPTS_GUEST;

  const sendQuestion = async (rawText) => {
    const question = rawText.trim();
    if (!question || thinking) return;

    const historyForApi = messages
      .filter((m) => m.id !== 'welcome' && !m.isError)
      .slice(-10)
      .map((m) => ({ role: m.role, text: m.text }));

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: question,
      products: [],
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setThinking(true);

    try {
      const res = await aiApi.chat({
        message: question,
        history: historyForApi,
      });
      const data = res.data?.data;
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: 'model',
          text: data?.reply || 'Mình chưa có câu trả lời phù hợp, bạn thử hỏi cách khác nhé!',
          products: data?.products || [],
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'model',
          text: getErrorMessage(err, 'Trợ lý AI hiện không phản hồi được. Bạn vui lòng thử lại sau!'),
          products: [],
          isError: true,
        },
      ]);
    } finally {
      setThinking(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendQuestion(input);
  };

  const handleReset = () => {
    if (thinking) return;
    setMessages([INITIAL_WELCOME]);
    setCartNotice('');
  };

  const handleQuickAddCart = async (product) => {
    if (!isAuthenticated) {
      onClose();
      navigate('/login', {
        state: { errorMessage: 'Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng.' },
      });
      return;
    }

    setAddingId(product._id);
    try {
      await addToCart(product._id, 1);
      setCartNotice(`Đã thêm "${product.productName}" vào giỏ hàng!`);
    } catch (err) {
      setCartNotice(getErrorMessage(err, 'Không thể thêm vào giỏ hàng.'));
    } finally {
      setAddingId('');
    }
  };

  const handleViewProduct = (product) => {
    onClose();
    navigate(`/?keyword=${encodeURIComponent(product.productName)}`);
  };

  return (
    <section className="chat-widget-window ai-widget-window" aria-label="Trợ lý AI PhoneStore">
      <header className="chat-widget-header ai-widget-header">
        <div className="chat-widget-header-info">
          <span className="chat-widget-avatar ai-widget-avatar" aria-hidden="true">
            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z" />
              <path d="M19 3v4" />
              <path d="M21 5h-4" />
            </svg>
          </span>
          <div>
            <h4>Trợ lý AI PhoneStore</h4>
            <span className="chat-widget-status">
              <span className="chat-status-dot chat-status-dot--online" />
              Tư vấn sản phẩm & chính sách 24/7
            </span>
          </div>
        </div>

        <div className="ai-header-actions">
          <button
            type="button"
            className="chat-widget-close"
            onClick={handleReset}
            title="Làm mới cuộc trò chuyện"
            aria-label="Làm mới cuộc trò chuyện"
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="23 4 23 10 17 10" />
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
            </svg>
          </button>
          <button
            type="button"
            className="chat-widget-close"
            onClick={onClose}
            aria-label="Đóng trợ lý AI"
          >
            <svg
              width="16"
              height="16"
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
          </button>
        </div>
      </header>

      <div className="chat-widget-body">
        {cartNotice && <div className="ai-cart-toast">{cartNotice}</div>}

        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div key={msg.id} className={`ai-msg-group${isUser ? ' ai-msg-group--mine' : ''}`}>
              <div className={`chat-bubble-row${isUser ? ' chat-bubble-row--mine' : ''}`}>
                <div
                  className={`chat-bubble${isUser ? ' chat-bubble--mine' : ''}${
                    msg.isError ? ' ai-bubble--error' : ''
                  }`}
                >
                  {isUser ? <p>{msg.text}</p> : <FormattedText text={msg.text} />}
                </div>
              </div>

              {!isUser && msg.products && msg.products.length > 0 && (
                <div className="ai-product-cards">
                  {msg.products.map((p) => {
                    const outOfStock = (p.stockQuantity || 0) <= 0;
                    return (
                      <div key={p._id} className="ai-product-card">
                        <div className="ai-product-thumb">
                          {p.image ? (
                            <img src={getImageUrl(p.image)} alt={p.productName} />
                          ) : (
                            <span>—</span>
                          )}
                        </div>
                        <div className="ai-product-meta">
                          <div className="ai-product-name" title={p.productName}>
                            {p.productName}
                          </div>
                          <div className="ai-product-price">{formatVND(p.price)}</div>
                          <div className="ai-product-actions">
                            <button
                              type="button"
                              className="ai-mini-btn ai-mini-btn--ghost"
                              onClick={() => handleViewProduct(p)}
                            >
                              Xem
                            </button>
                            <button
                              type="button"
                              className="ai-mini-btn ai-mini-btn--primary"
                              disabled={outOfStock || addingId === p._id}
                              onClick={() => handleQuickAddCart(p)}
                            >
                              {outOfStock
                                ? 'Hết hàng'
                                : addingId === p._id
                                ? 'Đang thêm...'
                                : '+ Giỏ'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {messages.length === 1 && !thinking && (
          <div className="ai-quick-prompts">
            <span className="ai-quick-label">Gợi ý nhanh:</span>
            <div className="ai-quick-chips">
              {quickPrompts.map((q) => (
                <button
                  key={q}
                  type="button"
                  className="ai-quick-chip"
                  onClick={() => sendQuestion(q)}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {thinking && (
          <div className="chat-bubble-row">
            <div className="chat-bubble ai-thinking-bubble">
              <span className="ai-dot" />
              <span className="ai-dot" />
              <span className="ai-dot" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {isAuthenticated && onSwitchToStaff && (
        <div className="ai-handoff-bar">
          <span>Cần trao đổi trực tiếp?</span>
          <button type="button" className="ai-handoff-btn" onClick={onSwitchToStaff}>
            Chat với nhân viên →
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="chat-widget-form">
        <input
          type="text"
          className="form-input chat-widget-input"
          placeholder="Hỏi về giá máy, bảo hành, voucher..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={thinking}
          maxLength={1000}
        />
        <button
          type="submit"
          className="btn btn-primary chat-send-btn"
          disabled={!input.trim() || thinking}
          aria-label="Gửi câu hỏi cho AI"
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
  );
}
