import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../../components/Header';
import Alert from '../../components/Alert';
import PasswordInput from '../../components/PasswordInput';
import userApi from '../../api/userApi';
import { getErrorMessage } from '../../utils/format';

const EMPTY_FORM = {
  username: '',
  password: '',
  fullName: '',
  email: '',
  phoneNumber: '',
};

export default function StaffManagementPage() {
  const [staffList, setStaffList] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(true);
  const hasLoadedRef = useRef(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === keyword) return;
    const timer = setTimeout(() => {
      setKeyword(trimmed);
    }, 200);
    return () => clearTimeout(timer);
  }, [searchInput, keyword]);

  const fetchStaff = useCallback(async () => {
    if (!hasLoadedRef.current) {
      setLoading(true);
    }
    try {
      const params = keyword.trim() ? { keyword: keyword.trim() } : {};
      const res = await userApi.getStaffList(params);
      setStaffList(res.data?.data || []);
      hasLoadedRef.current = true;
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Không thể tải danh sách nhân viên.'));
    } finally {
      setLoading(false);
    }
  }, [keyword]);

  useEffect(() => {
    fetchStaff();
  }, [fetchStaff]);

  const openCreateForm = () => {
    setEditingStaff(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
    setErrorMessage('');
  };

  const openEditForm = (staff) => {
    setEditingStaff(staff);
    setForm({
      username: staff.username || '',
      password: '',
      fullName: staff.fullName || '',
      email: staff.email || '',
      phoneNumber: staff.phoneNumber || '',
    });
    setFormOpen(true);
    setErrorMessage('');
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingStaff(null);
    setForm(EMPTY_FORM);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setKeyword(searchInput.trim());
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setKeyword('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setSubmitting(true);

    try {
      if (editingStaff) {
        const payload = {
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          phoneNumber: form.phoneNumber.trim(),
        };
        if (form.password) {
          payload.newPassword = form.password;
        }
        const res = await userApi.updateStaff(editingStaff._id, payload);
        setSuccessMessage(res.data?.message || 'Cập nhật thông tin nhân viên thành công!');
      } else {
        const res = await userApi.createStaff({
          username: form.username.trim(),
          password: form.password,
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          phoneNumber: form.phoneNumber.trim(),
        });
        setSuccessMessage(res.data?.message || 'Tạo tài khoản nhân viên thành công!');
      }
      closeForm();
      fetchStaff();
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Không thể lưu thông tin nhân viên!'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (staff) => {
    const currentlyActive = staff.isActive !== false;
    const actionLabel = currentlyActive ? 'khóa' : 'mở khóa';
    if (
      !window.confirm(
        `Bạn có chắc chắn muốn ${actionLabel} tài khoản nhân viên "${staff.fullName || staff.username}"?`
      )
    ) {
      return;
    }

    setErrorMessage('');
    setSuccessMessage('');
    try {
      const res = await userApi.toggleStaffStatus(staff._id, !currentlyActive);
      const updated = res.data?.data;
      setStaffList((prev) =>
        prev.map((item) => (item._id === staff._id ? updated || { ...item, isActive: !currentlyActive } : item))
      );
      setSuccessMessage(res.data?.message || `Đã ${actionLabel} tài khoản nhân viên!`);
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Không thể cập nhật trạng thái nhân viên.'));
    }
  };

  const handleDelete = async (staff) => {
    if (
      !window.confirm(
        `Bạn có chắc chắn muốn xóa vĩnh viễn tài khoản nhân viên "${staff.fullName || staff.username}"?`
      )
    ) {
      return;
    }

    setErrorMessage('');
    setSuccessMessage('');
    try {
      const res = await userApi.deleteStaff(staff._id);
      setStaffList((prev) => prev.filter((item) => item._id !== staff._id));
      if (editingStaff?._id === staff._id) {
        closeForm();
      }
      setSuccessMessage(res.data?.message || 'Đã xóa tài khoản nhân viên!');
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Không thể xóa tài khoản nhân viên.'));
    }
  };

  const activeCount = staffList.filter((s) => s.isActive !== false).length;
  const lockedCount = staffList.length - activeCount;

  return (
    <div className="app-shell">
      <Header />

      <main className="page-container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Quản lý nhân viên</h1>
            <p className="page-subtitle">
              Tạo tài khoản và quản lý nhân viên xử lý đơn hàng của cửa hàng
            </p>
          </div>
          <Link to="/" className="back-link">
            ← Quay lại trang chủ
          </Link>
        </div>

        <section className="staff-summary-grid" aria-label="Thống kê nhân viên">
          <div className="staff-summary-card">
            <span className="staff-summary-label">Tổng nhân viên</span>
            <span className="staff-summary-value">{staffList.length}</span>
          </div>
          <div className="staff-summary-card">
            <span className="staff-summary-label">Đang hoạt động</span>
            <span className="staff-summary-value staff-summary-value--active">{activeCount}</span>
          </div>
          <div className="staff-summary-card">
            <span className="staff-summary-label">Đang bị khóa</span>
            <span className="staff-summary-value staff-summary-value--locked">{lockedCount}</span>
          </div>
        </section>

        <section className="catalog-toolbar" aria-label="Tìm kiếm và thêm nhân viên">
          <form onSubmit={handleSearchSubmit} className="search-filter-form">
            <div className="search-input-wrap">
              <span className="search-input-icon" aria-hidden="true">
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </span>
              <input
                type="text"
                className="form-input"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm theo tên, tài khoản, email hoặc số điện thoại..."
              />
              {searchInput && (
                <button
                  type="button"
                  className="search-clear-btn"
                  onClick={() => setSearchInput('')}
                  aria-label="Xóa từ khóa tìm kiếm"
                >
                  ×
                </button>
              )}
            </div>
          </form>

          <button type="button" onClick={openCreateForm} className="btn btn-primary">
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span>Thêm nhân viên</span>
          </button>
        </section>

        <Alert type="success" message={successMessage} onClose={() => setSuccessMessage('')} />
        <Alert type="error" message={errorMessage} onClose={() => setErrorMessage('')} />

        {formOpen && (
          <section className="staff-form-card">
            <div className="staff-form-head">
              <div>
                <h3>{editingStaff ? `Cập nhật nhân viên: @${editingStaff.username}` : 'Tạo tài khoản nhân viên mới'}</h3>
                <p>
                  Nhân viên có quyền xem, xử lý và cập nhật trạng thái đơn hàng của khách hàng
                  (không thêm/sửa/xóa sản phẩm và không xem thống kê doanh thu).
                </p>
              </div>
              <button type="button" onClick={closeForm} className="btn btn-secondary btn-sm">
                Đóng
              </button>
            </div>

            <form onSubmit={handleSubmit} className="staff-form-body">
              <div className="staff-form-grid">
                <div>
                  <label htmlFor="staff-username" className="field-label">
                    Tên đăng nhập <span className="field-required">*</span>
                  </label>
                  <input
                    id="staff-username"
                    name="username"
                    type="text"
                    className="form-input"
                    value={form.username}
                    onChange={handleChange}
                    placeholder="VD: staff01"
                    required
                    readOnly={Boolean(editingStaff)}
                  />
                </div>

                <div>
                  <label htmlFor="staff-fullName" className="field-label">
                    Họ và tên <span className="field-required">*</span>
                  </label>
                  <input
                    id="staff-fullName"
                    name="fullName"
                    type="text"
                    className="form-input"
                    value={form.fullName}
                    onChange={handleChange}
                    placeholder="Nguyễn Văn A"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="staff-email" className="field-label">
                    Email <span className="field-required">*</span>
                  </label>
                  <input
                    id="staff-email"
                    name="email"
                    type="email"
                    className="form-input"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="nhanvien@phonestore.com"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="staff-phone" className="field-label">
                    Số điện thoại
                  </label>
                  <input
                    id="staff-phone"
                    name="phoneNumber"
                    type="text"
                    className="form-input"
                    value={form.phoneNumber}
                    onChange={handleChange}
                    placeholder="0912 345 678"
                  />
                </div>

                <div className="staff-form-full">
                  <label htmlFor="staff-password" className="field-label">
                    {editingStaff ? 'Mật khẩu mới (để trống nếu không đổi)' : 'Mật khẩu'}{' '}
                    {!editingStaff && <span className="field-required">*</span>}
                  </label>
                  <PasswordInput
                    id="staff-password"
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder={editingStaff ? 'Nhập mật khẩu mới nếu muốn đặt lại' : 'Nhập mật khẩu'}
                    required={!editingStaff}
                    autoComplete="new-password"
                  />
                </div>
              </div>

              <div className="staff-form-actions">
                <button type="button" onClick={closeForm} className="btn btn-secondary">
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting
                    ? 'Đang lưu...'
                    : editingStaff
                    ? 'Lưu thay đổi'
                    : 'Tạo tài khoản'}
                </button>
              </div>
            </form>
          </section>
        )}

        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <span>Đang tải danh sách nhân viên...</span>
          </div>
        ) : staffList.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
            <h3>{keyword ? 'Không tìm thấy nhân viên phù hợp' : 'Chưa có tài khoản nhân viên'}</h3>
            <p>
              {keyword
                ? `Không có nhân viên nào khớp với từ khóa "${keyword}".`
                : 'Bấm "Thêm nhân viên" để cấp tài khoản vận hành cho nhân viên cửa hàng.'}
            </p>
            {keyword ? (
              <button type="button" onClick={handleClearSearch} className="btn btn-soft-primary">
                Xem tất cả nhân viên
              </button>
            ) : (
              <button type="button" onClick={openCreateForm} className="btn btn-primary">
                + Thêm nhân viên đầu tiên
              </button>
            )}
          </div>
        ) : (
          <section className="orders-card">
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Nhân viên</th>
                    <th>Email</th>
                    <th>Số điện thoại</th>
                    <th>Trạng thái</th>
                    <th>Hành động</th>
                  </tr>
                </thead>
                <tbody>
                  {staffList.map((staff) => {
                    const isActive = staff.isActive !== false;
                    const displayName = staff.fullName?.trim() || staff.username;
                    const initial = displayName.charAt(0).toUpperCase();
                    return (
                      <tr key={staff._id}>
                        <td>
                          <div className="staff-identity">
                            <span className="customer-avatar">{initial}</span>
                            <div>
                              <div className="staff-name">{displayName}</div>
                              <div className="staff-handle">@{staff.username}</div>
                            </div>
                          </div>
                        </td>
                        <td>{staff.email || '—'}</td>
                        <td>{staff.phoneNumber || '—'}</td>
                        <td>
                          <span
                            className={`staff-status-pill ${
                              isActive ? 'staff-status-pill--active' : 'staff-status-pill--locked'
                            }`}
                          >
                            {isActive ? 'Đang hoạt động' : 'Đã khóa'}
                          </span>
                        </td>
                        <td>
                          <div className="staff-row-actions">
                            <button
                              type="button"
                              onClick={() => openEditForm(staff)}
                              className="btn btn-soft-primary btn-sm"
                            >
                              Sửa
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(staff)}
                              className={`btn btn-sm ${
                                isActive ? 'btn-secondary' : 'btn-success'
                              }`}
                            >
                              {isActive ? 'Khóa' : 'Mở khóa'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(staff)}
                              className="btn btn-soft-danger btn-sm"
                            >
                              Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
