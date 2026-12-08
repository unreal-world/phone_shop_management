import axiosClient from './axiosClient';

const authApi = {
  register: (data) => axiosClient.post('/auth/register', data),
  login: (data) => axiosClient.post('/auth/login', data),
  getMe: () => axiosClient.get('/auth/me'),
  lookupForgotPassword: (username) =>
    axiosClient.get('/auth/forgot-password', { params: { username } }),
  forgotPassword: (data) => axiosClient.post('/auth/forgot-password', data),
  validateResetToken: (token) => axiosClient.get(`/auth/reset-password/${encodeURIComponent(token)}`),
  resetPassword: (data) => axiosClient.post('/auth/reset-password', data),
};

export default authApi;
