import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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

  const handleLogout = (e) => {
    e.preventDefault();
    logout();
    navigate('/');
  };

  const displayName = user?.fullName?.trim() ? user.fullName : user?.username;

  return (
    <div className="auth-page">
      <div className="profile-container">
        <div className="profile-header">
          <div className="avatar">👤</div>
          <h2>{displayName}</h2>
          <span className="username-badge">@{user?.username}</span>
        </div>

        <Alert type="error" message={error} variant="auth" />
        <Alert type="success" message={success} variant="auth" />

        <form onSubmit={handleSubmit}>
          <div className="section-title">Thông tin cá nhân</div>

          <div className="form-group">
            <label>Tên đăng nhập</label>
            <input type="text" value={user?.username || ''} readOnly />
          </div>

          <div className="form-group">
            <label htmlFor="fullName">Họ và tên</label>
            <input
              type="text"
              id="fullName"
              name="fullName"
              placeholder="Nhập họ và tên"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Email</label>
              <input type="email" value={user?.email || ''} readOnly />
            </div>
            <div className="form-group">
              <label htmlFor="phoneNumber">Số điện thoại</label>
              <input
                type="text"
                id="phoneNumber"
                name="phoneNumber"
                placeholder="0123 456 789"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
              />
            </div>
          </div>

          <div className="section-title">Đổi mật khẩu</div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="newPassword">Mật khẩu mới</label>
              <PasswordInput
                id="newPassword"
                name="newPassword"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Nhập mật khẩu mới"
                autoComplete="new-password"
              />
            </div>
            <div className="form-group">
              <label htmlFor="confirmNewPassword">Xác nhận mật khẩu</label>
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
          <p className="hint-text">Để trống nếu không muốn đổi mật khẩu.</p>

          <button type="submit" className="btn-save" disabled={submitting}>
            {submitting ? 'Đang lưu...' : '💾 Lưu thay đổi'}
          </button>
        </form>

        <div className="nav-links">
          <Link to="/">← Trang chủ</Link>
          <a href="/logout" onClick={handleLogout}>
            Đăng xuất →
          </a>
        </div>
      </div>
    </div>
  );
}
