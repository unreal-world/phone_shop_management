import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import authApi from '../../api/authApi';
import Alert from '../../components/Alert';
import PasswordInput from '../../components/PasswordInput';
import { getErrorMessage } from '../../utils/format';

const EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export default function RegisterPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    username: '',
    password: '',
    confirmPassword: '',
    fullName: '',
    email: '',
    phoneNumber: '',
  });
  const [serverError, setServerError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const errors = {};
    if (!form.username.trim()) {
      errors.username = 'Vui lòng nhập tên đăng nhập!';
    }
    if (!form.password) {
      errors.password = 'Vui lòng nhập mật khẩu!';
    }
    if (!form.fullName.trim()) {
      errors.fullName = 'Vui lòng nhập họ và tên!';
    }
    if (!form.email.trim()) {
      errors.email = 'Vui lòng nhập địa chỉ email!';
    } else if (!EMAIL_PATTERN.test(form.email.trim())) {
      errors.email = 'Email không đúng định dạng chuẩn (ví dụ: user@example.com)!';
    }
    if (form.password !== form.confirmPassword) {
      errors.confirmPassword = 'Mật khẩu xác nhận không khớp!';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const res = await authApi.register({
        username: form.username.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phoneNumber: form.phoneNumber.trim(),
      });
      navigate('/login', {
        replace: true,
        state: {
          successMessage: res.data?.message || 'Đăng ký thành công! Vui lòng đăng nhập.',
        },
      });
    } catch (err) {
      setServerError(getErrorMessage(err, 'Đăng ký thất bại!'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card auth-card--wide">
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
              <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="8.5" cy="7" r="4" />
              <line x1="20" y1="8" x2="20" y2="14" />
              <line x1="23" y1="11" x2="17" y2="11" />
            </svg>
          </div>
          <h2>Tạo tài khoản mới</h2>
          <p className="auth-subtitle">Đăng ký tài khoản để mua sắm nhanh chóng tại PhoneStore</p>
        </div>

        <Alert type="error" message={serverError} onClose={() => setServerError('')} />

        <form onSubmit={handleSubmit} noValidate>
          <div className="auth-form-group">
            <label htmlFor="username" className="field-label">
              Tên đăng nhập <span className="field-required">*</span>
            </label>
            <input
              type="text"
              id="username"
              name="username"
              className="form-input"
              placeholder="Nhập tên đăng nhập"
              value={form.username}
              onChange={handleChange}
              required
            />
            {fieldErrors.username && <div className="field-error">{fieldErrors.username}</div>}
          </div>

          <div className="auth-form-row">
            <div className="auth-form-group">
              <label htmlFor="password" className="field-label">
                Mật khẩu <span className="field-required">*</span>
              </label>
              <PasswordInput
                id="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Nhập mật khẩu"
                required
                autoComplete="new-password"
              />
              {fieldErrors.password && <div className="field-error">{fieldErrors.password}</div>}
            </div>

            <div className="auth-form-group">
              <label htmlFor="confirmPassword" className="field-label">
                Xác nhận mật khẩu <span className="field-required">*</span>
              </label>
              <PasswordInput
                id="confirmPassword"
                name="confirmPassword"
                value={form.confirmPassword}
                onChange={handleChange}
                placeholder="Nhập lại mật khẩu"
                required
                autoComplete="new-password"
              />
              {fieldErrors.confirmPassword && (
                <div className="field-error">{fieldErrors.confirmPassword}</div>
              )}
            </div>
          </div>

          <div className="auth-form-group">
            <label htmlFor="fullName" className="field-label">
              Họ và tên <span className="field-required">*</span>
            </label>
            <input
              type="text"
              id="fullName"
              name="fullName"
              className="form-input"
              placeholder="Nhập họ và tên"
              value={form.fullName}
              onChange={handleChange}
              required
            />
            {fieldErrors.fullName && <div className="field-error">{fieldErrors.fullName}</div>}
          </div>

          <div className="auth-form-row">
            <div className="auth-form-group">
              <label htmlFor="email" className="field-label">
                Email <span className="field-required">*</span>
              </label>
              <input
                type="email"
                id="email"
                name="email"
                className="form-input"
                placeholder="example@email.com"
                value={form.email}
                onChange={handleChange}
                required
              />
              {fieldErrors.email && <div className="field-error">{fieldErrors.email}</div>}
            </div>

            <div className="auth-form-group">
              <label htmlFor="phoneNumber" className="field-label">
                Số điện thoại
              </label>
              <input
                type="text"
                id="phoneNumber"
                name="phoneNumber"
                className="form-input"
                placeholder="0123 456 789"
                value={form.phoneNumber}
                onChange={handleChange}
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg auth-submit-btn"
            disabled={submitting}
          >
            {submitting ? 'Đang đăng ký...' : 'Đăng ký tài khoản'}
          </button>
        </form>

        <div className="auth-footer-links">
          <div>
            Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
          </div>
          <Link to="/" className="auth-home-link">
            ← Quay về trang chủ
          </Link>
        </div>
      </div>
    </div>
  );
}
