import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Header() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const displayName = user?.fullName?.trim() ? user.fullName : user?.username;

  return (
    <div className="header">
      <h1>
        <Link to="/">Phone Store</Link>
      </h1>
      <div className="nav-buttons">
        {isAuthenticated ? (
          <>
            <span>
              Xin chào, <strong>{displayName}</strong>!
            </span>
            <Link to="/profile" className="btn-info">
              Quản lý tài khoản
            </Link>
            {!isAdmin && (
              <Link to="/my-orders" className="btn-success">
                Đơn hàng của tôi
              </Link>
            )}
            {isAdmin && (
              <>
                <Link to="/admin/orders" className="btn-primary">
                  Quản lý Đơn hàng
                </Link>
                <Link to="/admin/statistics" className="btn-info">
                  Thống kê
                </Link>
              </>
            )}
            <button type="button" onClick={handleLogout} className="btn-danger">
              Đăng xuất
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="btn-primary">
              Đăng nhập
            </Link>
            <Link to="/register" className="btn-success">
              Đăng ký
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
