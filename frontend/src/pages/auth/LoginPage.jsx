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
      <div className="auth-card">
        <div className="auth-brand-head">
          <div className="auth-icon-circle" aria-hidden="true">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
          <h2>Đăng nhập</h2>
          <p className="auth-subtitle">Chào mừng bạn quay lại PhoneStore</p>
        </div>

        <Alert type="error" message={error} onClose={() => setError('')} />
        <Alert type="success" message={success} onClose={() => setSuccess('')} />

        <form onSubmit={handleSubmit}>
          <div className="auth-form-group">
            <label htmlFor="username" className="field-label">
              Tên đăng nhập
            </label>
            <input
              ref={usernameRef}
              type="text"
              id="username"
              name="username"
              className="form-input"
              placeholder="Nhập tên đăng nhập"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoComplete="username"
            />
          </div>

          <div className="auth-form-group">
            <label htmlFor="password" className="field-label">
              Mật khẩu
            </label>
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

          <button
            type="submit"
            className="btn btn-primary btn-lg auth-submit-btn"
            disabled={submitting}
          >
            {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>

        <div className="auth-footer-links">
          <div>
            Chưa có tài khoản? <Link to="/register">Đăng ký ngay</Link>
          </div>
          <div>
            <a href="/forgot-password" onClick={handleForgotPassword}>
              Quên mật khẩu?
            </a>
          </div>
          <Link to="/" className="auth-home-link">
            ← Quay về trang chủ
          </Link>
        </div>
      </div>
    </div>
  );
}
