import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useChat } from '../context/ChatContext';
import NotificationBell from './NotificationBell';

export default function Header() {
  const { user, isAuthenticated, isAdmin, isStaff, isManager, logout } = useAuth();
  const { itemCount } = useCart();
  const { unreadChatCount } = useChat();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const displayName = user?.fullName?.trim() ? user.fullName : user?.username;
  const avatarLetter = (displayName || 'U').trim().charAt(0).toUpperCase();
  const isActive = (path) => location.pathname === path;

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link to="/" className="brand-link">
          <span className="brand-logo-badge" aria-hidden="true">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="6" y="2" width="12" height="20" rx="2.5" />
              <line x1="12" y1="18" x2="12.01" y2="18" />
            </svg>
          </span>
          <span className="brand-name">
            Phone<span>Store</span>
          </span>
        </Link>

        <nav className="header-nav" aria-label="Điều hướng chính">
          {(!isAuthenticated || !isManager) && (
            <Link
              to="/cart"
              className={`header-cart-btn${isActive('/cart') ? ' header-cart-btn--active' : ''}`}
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
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
              <span>Giỏ hàng</span>
              {isAuthenticated && itemCount > 0 && (
                <span className="header-cart-count">{itemCount}</span>
              )}
            </Link>
          )}

          {isAuthenticated ? (
            <>
              {!isManager && (
                <>
                  <Link
                    to="/my-orders"
                    className={`nav-link${isActive('/my-orders') ? ' nav-link--active' : ''}`}
                  >
                    Đơn hàng của tôi
                  </Link>
                  <NotificationBell />
                </>
              )}

              {isManager && (
                <>
                  <Link
                    to="/admin/orders"
                    className={`nav-link${isActive('/admin/orders') ? ' nav-link--active' : ''}`}
                  >
                    Quản lý đơn hàng
                  </Link>
                  <Link
                    to="/admin/chat"
                    className={`nav-link${isActive('/admin/chat') ? ' nav-link--active' : ''}`}
                  >
                    <span>Tin nhắn</span>
                    {unreadChatCount > 0 && (
                      <span className="nav-unread-badge">
                        {unreadChatCount > 9 ? '9+' : unreadChatCount}
                      </span>
                    )}
                  </Link>
                </>
              )}

              {isAdmin && (
                <>
                  <Link
                    to="/admin/staff"
                    className={`nav-link${isActive('/admin/staff') ? ' nav-link--active' : ''}`}
                  >
                    Nhân viên
                  </Link>
                  <Link
                    to="/admin/statistics"
                    className={`nav-link${isActive('/admin/statistics') ? ' nav-link--active' : ''}`}
                  >
                    Thống kê
                  </Link>
                </>
              )}

              <span className="header-divider" aria-hidden="true" />

              <Link
                to="/profile"
                className={`header-user-chip${isActive('/profile') ? ' header-user-chip--active' : ''}`}
                title="Quản lý tài khoản"
              >
                <span className="header-user-avatar">{avatarLetter}</span>
                <span>{displayName}</span>
                {(isAdmin || isStaff) && (
                  <span className={`header-role-tag${isAdmin ? ' header-role-tag--admin' : ''}`}>
                    {isAdmin ? 'Admin' : 'NV'}
                  </span>
                )}
              </Link>

              <button type="button" onClick={handleLogout} className="header-logout-btn">
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                <span>Đăng xuất</span>
              </button>
            </>
          ) : (
            <>
              <span className="header-divider" aria-hidden="true" />
              <Link to="/login" className="btn btn-secondary btn-sm">
                Đăng nhập
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Đăng ký
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
