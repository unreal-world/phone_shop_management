import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import notificationApi from '../api/notificationApi';
import { formatDate } from '../utils/format';

const formatRelativeTime = (dateInput) => {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Vừa xong';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} giờ trước`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay} ngày trước`;
  return formatDate(dateInput);
};

const getTypeTone = (type) => {
  switch (type) {
    case 'DELIVERED':
      return 'success';
    case 'DELIVERING':
      return 'warning';
    case 'CANCELLED':
      return 'danger';
    default:
      return 'primary';
  }
};

export default function NotificationBell() {
  const navigate = useNavigate();
  const containerRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const fetchNotifications = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const res = await notificationApi.getAll({ limit: 20 });
      const data = res.data?.data;
      setNotifications(data?.notifications || []);
      setUnreadCount(data?.unreadCount || 0);
    } catch {
      // Ignore transient network errors during background polling
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications({ silent: true });

    const interval = setInterval(() => {
      fetchNotifications({ silent: true });
    }, 15000);

    const handleFocus = () => {
      fetchNotifications({ silent: true });
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, [fetchNotifications]);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleToggle = () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen) {
      fetchNotifications({ silent: notifications.length > 0 });
    }
  };

  const handleItemClick = async (item) => {
    if (!item.isRead) {
      setNotifications((prev) =>
        prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      try {
        const res = await notificationApi.markAsRead(item._id);
        if (typeof res.data?.data?.unreadCount === 'number') {
          setUnreadCount(res.data.data.unreadCount);
        }
      } catch {
        // Keep optimistic UI
      }
    }
    setOpen(false);
    navigate('/my-orders');
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    try {
      await notificationApi.markAllAsRead();
    } catch {
      fetchNotifications({ silent: true });
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    const target = notifications.find((n) => n._id === id);
    setNotifications((prev) => prev.filter((n) => n._id !== id));
    if (target && !target.isRead) {
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    try {
      const res = await notificationApi.remove(id);
      if (typeof res.data?.data?.unreadCount === 'number') {
        setUnreadCount(res.data.data.unreadCount);
      }
    } catch {
      fetchNotifications({ silent: true });
    }
  };

  return (
    <div className="notif-wrapper" ref={containerRef}>
      <button
        type="button"
        className={`notif-bell-btn${open ? ' notif-bell-btn--active' : ''}`}
        onClick={handleToggle}
        aria-label="Thông báo"
        aria-expanded={open}
        title="Thông báo"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unreadCount > 0 && (
          <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="notif-dropdown" role="dialog" aria-label="Danh sách thông báo">
          <div className="notif-dropdown-head">
            <div className="notif-dropdown-title">
              <span>Thông báo</span>
              {unreadCount > 0 && <span className="notif-unread-pill">{unreadCount} mới</span>}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                className="notif-mark-all-btn"
                onClick={handleMarkAllRead}
              >
                Đọc tất cả
              </button>
            )}
          </div>

          <div className="notif-dropdown-list">
            {loading && notifications.length === 0 ? (
              <div className="notif-empty">Đang tải thông báo...</div>
            ) : notifications.length === 0 ? (
              <div className="notif-empty">
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                <span>Bạn chưa có thông báo nào</span>
              </div>
            ) : (
              notifications.map((item) => {
                const tone = getTypeTone(item.type);
                return (
                  <div
                    key={item._id}
                    role="button"
                    tabIndex={0}
                    className={`notif-item${!item.isRead ? ' notif-item--unread' : ''}`}
                    onClick={() => handleItemClick(item)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleItemClick(item);
                      }
                    }}
                  >
                    <span className={`notif-icon notif-icon--${tone}`} aria-hidden="true">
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
                        {tone === 'success' ? (
                          <polyline points="20 6 9 17 4 12" />
                        ) : tone === 'danger' ? (
                          <>
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                          </>
                        ) : (
                          <>
                            <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                            <line x1="3" y1="6" x2="21" y2="6" />
                          </>
                        )}
                      </svg>
                    </span>

                    <div className="notif-item-content">
                      <div className="notif-item-title">
                        <span>{item.title}</span>
                        {!item.isRead && <span className="notif-unread-dot" />}
                      </div>
                      <p className="notif-item-msg">{item.message}</p>
                      <span className="notif-item-time">{formatRelativeTime(item.createdAt)}</span>
                    </div>

                    <button
                      type="button"
                      className="notif-delete-btn"
                      onClick={(e) => handleDelete(e, item._id)}
                      title="Xóa thông báo"
                      aria-label="Xóa thông báo"
                    >
                      ×
                    </button>
                  </div>
                );
              })
            )}
          </div>

          <div className="notif-dropdown-foot">
            <Link to="/my-orders" onClick={() => setOpen(false)}>
              Xem tất cả đơn hàng của tôi →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
