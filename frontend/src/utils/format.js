const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

export const formatVND = (amount) => {
  const num = Number(amount) || 0;
  return `${Math.round(num).toLocaleString('en-US')} VNĐ`;
};

export const formatNumber = (amount) => {
  const num = Number(amount) || 0;
  return Math.round(num).toLocaleString('en-US');
};

export const formatDate = (dateInput) => {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

export const getImageUrl = (imagePath) => {
  if (!imagePath) return '';
  if (/^https?:\/\//i.test(imagePath) || imagePath.startsWith('data:')) {
    return imagePath;
  }
  return `${API_URL}${imagePath.startsWith('/') ? '' : '/'}${imagePath}`;
};

export const getErrorMessage = (error, fallback = 'Đã xảy ra lỗi, vui lòng thử lại!') => {
  return error?.response?.data?.message || error?.message || fallback;
};
