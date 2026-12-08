import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Alert from '../../components/Alert';
import PasswordInput from '../../components/PasswordInput';
import { getErrorMessage } from '../../utils/format';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const usernameRef = useRef(null);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(location.state?.errorMessage || '');
  const [success, setSuccess] = useState(location.state?.successMessage || '');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      await login(username.trim(), password);
      const target = location.state?.from?.pathname || '/';
      navigate(target, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Tên đăng nhập hoặc mật khẩu không đúng!'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = (e) => {
    e.preventDefault();
    const cleanUsername = username.trim();
    if (!cleanUsername) {
      window.alert('Vui lòng nhập tên đăng nhập trước khi chọn Quên mật khẩu!');
      usernameRef.current?.focus();
      return;
    }
    navigate(`/forgot-password?username=${encodeURIComponent(cleanUsername)}`);
  };

  return (
    <div className="auth-page">
      <div className="login-container">
        <h2>🔐 Đăng nhập</h2>
        <p className="subtitle">Chào mừng trở lại Phone Store</p>

        <Alert type="error" message={error} variant="auth" />
        <Alert type="success" message={success} variant="auth" />

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="username">Tên đăng nhập</label>
            <input
              ref={usernameRef}
              type="text"
              id="username"
              name="username"
              placeholder="Nhập tên đăng nhập"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoComplete="username"
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Mật khẩu</label>
            <PasswordInput
              id="password"
              name="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu"
              required
              autoComplete="current-password"
            />
          </div>

          <button type="submit" className="btn-login" disabled={submitting}>
            {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>

        <div className="bottom-links">
          Chưa có tài khoản? <Link to="/register">Đăng ký ngay</Link>
        </div>

        <div className="bottom-links">
          <a href="/forgot-password" onClick={handleForgotPassword}>
            Quên mật khẩu?
          </a>
        </div>

        <div className="home-link">
          <Link to="/">← Quay về trang chủ</Link>
        </div>
      </div>
    </div>
  );
}
