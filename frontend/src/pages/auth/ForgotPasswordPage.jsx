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
              <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />
            </svg>
          </div>
          <h2>Quên mật khẩu</h2>
          <p className="auth-subtitle">Xác nhận gửi email khôi phục mật khẩu</p>
        </div>

        <Alert type="error" message={error} onClose={() => setError('')} />
        <Alert type="success" message={success} onClose={() => setSuccess('')} />

        {loading ? (
          <div className="loading-state" style={{ padding: '24px 0' }}>
            <div className="spinner" />
            <span>Đang kiểm tra tài khoản...</span>
          </div>
        ) : account ? (
          <>
            <div className="account-preview-box">
              <div className="account-preview-row">
                <span className="account-preview-label">Tên tài khoản</span>
                <span className="account-preview-value">{account.username}</span>
              </div>
              <div className="account-preview-row">
                <span className="account-preview-label">Email đăng ký</span>
                <span className="account-preview-value">{account.email}</span>
              </div>
            </div>

            {!success && (
              <form onSubmit={handleSendEmail}>
                <button
                  type="submit"
                  className="btn btn-primary btn-lg auth-submit-btn"
                  disabled={sending}
                >
                  {sending ? 'Đang gửi email...' : 'Gửi email đặt lại mật khẩu'}
                </button>
              </form>
            )}
          </>
        ) : (
          !success && (
            <form onSubmit={handleLookupSubmit}>
              <div className="auth-form-group">
                <label htmlFor="username" className="field-label">
                  Tên đăng nhập <span className="field-required">*</span>
                </label>
                <input
                  type="text"
                  id="username"
                  name="username"
                  className="form-input"
                  placeholder="Nhập tên đăng nhập của bạn"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary btn-lg auth-submit-btn">
                Tiếp tục
              </button>
            </form>
          )
        )}

        <div className="auth-footer-links">
          <Link to="/login">← Quay lại đăng nhập</Link>
          <Link to="/" className="auth-home-link">
            ← Quay về trang chủ
          </Link>
        </div>
      </div>
    </div>
  );
}
