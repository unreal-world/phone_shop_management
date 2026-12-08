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
      <div className="register-container">
        <h2>📝 Đăng ký</h2>
        <p className="subtitle">Tạo tài khoản mới tại Phone Store</p>

        <Alert type="error" message={serverError} variant="auth" />

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="username">
              Tên đăng nhập <span className="required">*</span>
            </label>
            <input
              type="text"
              id="username"
              name="username"
              placeholder="Nhập tên đăng nhập"
              value={form.username}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="password">
                Mật khẩu <span className="required">*</span>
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
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">
                Xác nhận mật khẩu <span className="required">*</span>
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
                <div className="client-error">{fieldErrors.confirmPassword}</div>
              )}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="fullName">
              Họ và tên <span className="required">*</span>
            </label>
            <input
              type="text"
              id="fullName"
              name="fullName"
              placeholder="Nhập họ và tên"
              value={form.fullName}
              onChange={handleChange}
              required
            />
            {fieldErrors.fullName && <div className="client-error">{fieldErrors.fullName}</div>}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="email">
                Email <span className="required">*</span>
              </label>
              <input
                type="email"
                id="email"
                name="email"
                placeholder="example@email.com"
                value={form.email}
                onChange={handleChange}
                required
              />
              {fieldErrors.email && <div className="client-error">{fieldErrors.email}</div>}
            </div>

            <div className="form-group">
              <label htmlFor="phoneNumber">Số điện thoại</label>
              <input
                type="text"
                id="phoneNumber"
                name="phoneNumber"
                placeholder="0123 456 789"
                value={form.phoneNumber}
                onChange={handleChange}
              />
            </div>
          </div>

          <button type="submit" className="btn-register" disabled={submitting}>
            {submitting ? 'Đang đăng ký...' : 'Đăng ký'}
          </button>
        </form>

        <div className="bottom-links">
          Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
        </div>

        <div className="home-link">
          <Link to="/">← Quay về trang chủ</Link>
        </div>
      </div>
    </div>
  );
}
