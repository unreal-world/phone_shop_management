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
      <div className="login-container">
        <h2>🔒 Đặt lại mật khẩu</h2>
        <p className="subtitle">Nhập mật khẩu mới cho tài khoản của bạn</p>

        <Alert type="error" message={error} variant="auth" />

        {checking ? (
          <p className="subtitle">Đang xác thực liên kết...</p>
        ) : (
          tokenValid && (
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="newPassword">
                  Mật khẩu mới <span className="required">*</span>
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

              <div className="form-group">
                <label htmlFor="confirmPassword">
                  Xác nhận mật khẩu <span className="required">*</span>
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
                {mismatchError && <div className="client-error">{mismatchError}</div>}
              </div>

              <button type="submit" className="btn-login" disabled={submitting}>
                {submitting ? 'Đang xử lý...' : 'Đặt lại mật khẩu'}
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
