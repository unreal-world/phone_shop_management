import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import authApi from '../../api/authApi';
import Alert from '../../components/Alert';
import { getErrorMessage } from '../../utils/format';

export default function ForgotPasswordPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryUsername = searchParams.get('username') || '';

  const [usernameInput, setUsernameInput] = useState(queryUsername);
  const [account, setAccount] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setUsernameInput(queryUsername);
    setSuccess('');

    if (!queryUsername.trim()) {
      setAccount(null);
      setError('Vui lòng nhập tên tài khoản trước khi chọn Quên mật khẩu!');
      return;
    }

    let active = true;
    const lookup = async () => {
      setLoading(true);
      setError('');
      setAccount(null);
      try {
        const res = await authApi.lookupForgotPassword(queryUsername.trim());
        if (active) {
          setAccount(res.data.data);
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err, 'Không tìm thấy tài khoản tương ứng!'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    lookup();
    return () => {
      active = false;
    };
  }, [queryUsername]);

  const handleLookupSubmit = (e) => {
    e.preventDefault();
    if (!usernameInput.trim()) {
      setError('Vui lòng nhập tên tài khoản trước khi chọn Quên mật khẩu!');
      return;
    }
    setSearchParams({ username: usernameInput.trim() });
  };

  const handleSendEmail = async (e) => {
    e.preventDefault();
    if (!account) return;
    setError('');
    setSending(true);

    try {
      const res = await authApi.forgotPassword({
        username: account.username,
        email: account.email,
      });
      setSuccess(
        res.data?.message ||
          `Đã gửi email đặt lại mật khẩu đến: ${account.email}. Vui lòng kiểm tra hộp thư của bạn!`
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Không thể gửi email đặt lại mật khẩu. Vui lòng thử lại!'));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="login-container">
        <h2>🔑 Quên mật khẩu</h2>
        <p className="subtitle">Xác nhận gửi email đặt lại mật khẩu</p>

        <Alert type="error" message={error} variant="auth" />
        <Alert type="success" message={success} variant="auth" />

        {loading ? (
          <p className="subtitle">Đang kiểm tra tài khoản...</p>
        ) : account ? (
          <>
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.06)',
                padding: '18px 20px',
                borderRadius: '12px',
                marginBottom: '24px',
                border: '1px solid rgba(255, 255, 255, 0.12)',
              }}
            >
              <div
                style={{
                  marginBottom: '10px',
                  color: 'rgba(255, 255, 255, 0.85)',
                  fontSize: '14px',
                }}
              >
                <span style={{ color: 'rgba(255, 255, 255, 0.6)' }}>Tên tài khoản:</span>
                <strong style={{ color: '#a78bfa', fontSize: '15px', marginLeft: '6px' }}>
                  {account.username}
                </strong>
              </div>
              <div style={{ color: 'rgba(255, 255, 255, 0.85)', fontSize: '14px' }}>
                <span style={{ color: 'rgba(255, 255, 255, 0.6)' }}>Email đăng ký:</span>
                <strong style={{ color: '#34d399', fontSize: '15px', marginLeft: '6px' }}>
                  {account.email}
                </strong>
              </div>
            </div>

            {!success && (
              <form onSubmit={handleSendEmail}>
                <button type="submit" className="btn-login" disabled={sending}>
                  {sending ? 'Đang gửi email...' : '📧 Gửi email'}
                </button>
              </form>
            )}
          </>
        ) : (
          !success && (
            <form onSubmit={handleLookupSubmit}>
              <div className="form-group">
                <label htmlFor="username">
                  Tên đăng nhập <span className="required">*</span>
                </label>
                <input
                  type="text"
                  id="username"
                  name="username"
                  placeholder="Nhập tên đăng nhập của bạn"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn-login">
                Tiếp tục
              </button>
            </form>
          )
        )}

        <div className="bottom-links">
          <Link to="/login">← Quay lại đăng nhập</Link>
        </div>

        <div className="home-link">
          <Link to="/">← Quay về trang chủ</Link>
        </div>
      </div>
    </div>
  );
}
