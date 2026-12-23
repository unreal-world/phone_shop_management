import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useChat } from '../context/ChatContext';
import AiChatWidget from './AiChatWidget';
import CustomerChatWidget from './CustomerChatWidget';

export default function FloatingAssistants() {
  const { isAuthenticated, isManager } = useAuth();
  const { unreadChatCount } = useChat();
  const [activePanel, setActivePanel] = useState(null); // null | 'ai' | 'staff'

  useEffect(() => {
    if (!isAuthenticated && activePanel === 'staff') {
      setActivePanel(null);
    }
  }, [isAuthenticated, activePanel]);

  if (isManager) {
    return null;
  }

  const togglePanel = (panel) => {
    setActivePanel((prev) => (prev === panel ? null : panel));
  };

  return (
    <div className="chat-widget-root">
      <AiChatWidget
        open={activePanel === 'ai'}
        onClose={() => setActivePanel(null)}
        onSwitchToStaff={isAuthenticated ? () => setActivePanel('staff') : null}
      />

      {isAuthenticated && (
        <CustomerChatWidget
          open={activePanel === 'staff'}
          onClose={() => setActivePanel(null)}
        />
      )}

      <div className="floating-fab-stack">
        {isAuthenticated && (
          <button
            type="button"
            className={`chat-fab-btn chat-fab-btn--staff${
              activePanel === 'staff' ? ' chat-fab-btn--active' : ''
            }`}
            onClick={() => togglePanel('staff')}
            aria-label={activePanel === 'staff' ? 'Đóng chat nhân viên' : 'Chat với nhân viên'}
            title="Chat với nhân viên hỗ trợ"
          >
            {activePanel === 'staff' ? (
              <svg
                width="20"
                height="20"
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
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            )}
            {activePanel !== 'staff' && unreadChatCount > 0 && (
              <span className="chat-fab-badge">
                {unreadChatCount > 9 ? '9+' : unreadChatCount}
              </span>
            )}
          </button>
        )}

        <button
          type="button"
          className={`chat-fab-btn chat-fab-btn--ai${
            activePanel === 'ai' ? ' chat-fab-btn--active' : ''
          }`}
          onClick={() => togglePanel('ai')}
          aria-label={activePanel === 'ai' ? 'Đóng trợ lý AI' : 'Mở trợ lý AI'}
          title="Trợ lý AI tư vấn sản phẩm"
        >
          {activePanel === 'ai' ? (
            <svg
              width="20"
              height="20"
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
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z" />
              <path d="M19 3v4" />
              <path d="M21 5h-4" />
            </svg>
          )}
          <span className="ai-fab-pill">AI</span>
        </button>
      </div>
    </div>
  );
}
