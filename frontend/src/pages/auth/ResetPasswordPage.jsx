import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import authApi from '../../api/authApi';
import Alert from '../../components/Alert';
import PasswordInput from '../../components/PasswordInput';
import { getErrorMessage } from '../../utils/format';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';

  const [tokenValid, setTokenValid] = useState(false);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mismatchError, setMismatchError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token.trim()) {
      setChecking(false);
      setTokenValid(false);
      setError('Liên kết không hợp lệ (thiếu mã token xác thực)!');
      return;
    }

    let active = true;
    const validate = async () => {
      setChecking(true);
      setError('');
      try {
        await authApi.validateResetToken(token.trim());
        if (active) {
          setTokenValid(true);
        }
      } catch (err) {
        if (active) {
          setTokenValid(false);
          setError(
            getErrorMessage(err, 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn!')
          );
        }
      } finally {
        if (active) {
          setChecking(false);
        }
      }
    };

    validate();
    return () => {
      active = false;
    };
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword !== confirmPassword) {
      setMismatchError('Mật khẩu không khớp!');
      return;
    }
    setMismatchError('');
    setSubmitting(true);

    try {
      const res = await authApi.resetPassword({
        token: token.trim(),
        newPassword,
        confirmPassword,
      });
      navigate('/login', {
        replace: true,
        state: {
          successMessage: res.data?.message || 'Đặt lại mật khẩu thành công! Vui lòng đăng nhập.',
        },
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Đặt lại mật khẩu thất bại!'));
    } finally {
      setSubmitting(false);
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
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
          </div>
          <h2>Đặt lại mật khẩu</h2>
          <p className="auth-subtitle">Nhập mật khẩu mới cho tài khoản của bạn</p>
        </div>

        <Alert type="error" message={error} onClose={() => setError('')} />

        {checking ? (
          <div className="loading-state" style={{ padding: '24px 0' }}>
            <div className="spinner" />
            <span>Đang xác thực liên kết...</span>
          </div>
        ) : (
          tokenValid && (
            <form onSubmit={handleSubmit}>
              <div className="auth-form-group">
                <label htmlFor="newPassword" className="field-label">
                  Mật khẩu mới <span className="field-required">*</span>
                </label>
                <PasswordInput
                  id="newPassword"
                  name="newPassword"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Nhập mật khẩu mới"
                  required
                  autoComplete="new-password"
                />
              </div>

              <div className="auth-form-group">
                <label htmlFor="confirmPassword" className="field-label">
                  Xác nhận mật khẩu <span className="field-required">*</span>
                </label>
                <PasswordInput
                  id="confirmPassword"
                  name="confirmPassword"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (mismatchError) setMismatchError('');
                  }}
                  placeholder="Nhập lại mật khẩu mới"
                  required
                  autoComplete="new-password"
                />
                {mismatchError && <div className="field-error">{mismatchError}</div>}
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-lg auth-submit-btn"
                disabled={submitting}
              >
                {submitting ? 'Đang xử lý...' : 'Đặt lại mật khẩu'}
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
