import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Alert from '../components/Alert';
import PasswordInput from '../components/PasswordInput';
import userApi from '../api/userApi';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../utils/format';

export default function ProfilePage() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || '');
      setPhoneNumber(user.phoneNumber || '');
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword && newPassword !== confirmNewPassword) {
      setError('Mật khẩu xác nhận không khớp!');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        fullName,
        phoneNumber,
      };
      if (newPassword) {
        payload.newPassword = newPassword;
        payload.confirmNewPassword = confirmNewPassword;
      }

      const res = await userApi.updateProfile(payload);
      if (res.data?.data) {
        updateUser(res.data.data);
      }
      setNewPassword('');
      setConfirmNewPassword('');
      setSuccess(res.data?.message || 'Cập nhật thông tin thành công!');
    } catch (err) {
      setError(getErrorMessage(err, 'Cập nhật thông tin thất bại!'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const displayName = user?.fullName?.trim() ? user.fullName : user?.username;
  const avatarLetter = (displayName || 'U').trim().charAt(0).toUpperCase();
  const roleLabel =
    user?.role === 'ADMIN' ? 'Quản trị viên' : user?.role === 'STAFF' ? 'Nhân viên' : 'Khách hàng';

  return (
    <div className="app-shell">
      <Header />

      <main className="page-container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Quản lý tài khoản</h1>
            <p className="page-subtitle">Cập nhật thông tin cá nhân và bảo mật mật khẩu của bạn</p>
          </div>
          <Link to="/" className="back-link">
            ← Quay lại trang chủ
          </Link>
        </div>

        <div className="profile-card">
          <div className="profile-banner">
            <div className="profile-avatar-lg">{avatarLetter}</div>
            <div>
              <h2>{displayName}</h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span className="profile-username-badge">@{user?.username}</span>
                <span className="profile-username-badge">{roleLabel}</span>
              </div>
            </div>
          </div>

          <div className="profile-body">
            <Alert type="error" message={error} onClose={() => setError('')} />
            <Alert type="success" message={success} onClose={() => setSuccess('')} />

            <form onSubmit={handleSubmit}>
              <h3 className="profile-section-title">Thông tin cá nhân</h3>

              <div className="auth-form-row">
                <div className="auth-form-group">
                  <label className="field-label">Tên đăng nhập</label>
                  <input type="text" className="form-input" value={user?.username || ''} readOnly />
                </div>

                <div className="auth-form-group">
                  <label className="field-label">Email</label>
                  <input type="email" className="form-input" value={user?.email || ''} readOnly />
                </div>
              </div>

              <div className="auth-form-row">
                <div className="auth-form-group">
                  <label htmlFor="fullName" className="field-label">
                    Họ và tên
                  </label>
                  <input
                    type="text"
                    id="fullName"
                    name="fullName"
                    className="form-input"
                    placeholder="Nhập họ và tên"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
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
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                  />
                </div>
              </div>

              <h3 className="profile-section-title profile-section-title--spaced">Đổi mật khẩu</h3>

              <div className="auth-form-row">
                <div className="auth-form-group">
                  <label htmlFor="newPassword" className="field-label">
                    Mật khẩu mới
                  </label>
                  <PasswordInput
                    id="newPassword"
                    name="newPassword"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Nhập mật khẩu mới"
                    autoComplete="new-password"
                  />
                </div>
                <div className="auth-form-group">
                  <label htmlFor="confirmNewPassword" className="field-label">
                    Xác nhận mật khẩu
                  </label>
                  <PasswordInput
                    id="confirmNewPassword"
                    name="confirmNewPassword"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu"
                    autoComplete="new-password"
                  />
                </div>
              </div>
              <p className="field-hint">Để trống nếu bạn không muốn đổi mật khẩu.</p>

              <div className="profile-actions">
                <button type="button" onClick={handleLogout} className="btn btn-soft-danger">
                  Đăng xuất
                </button>
                <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
                  {submitting ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
