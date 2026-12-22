import axiosClient from './axiosClient';

const notificationApi = {
  getAll: (params) => axiosClient.get('/notifications', { params }),
  markAsRead: (id) => axiosClient.patch(`/notifications/${id}/read`),
  markAllAsRead: () => axiosClient.patch('/notifications/read-all'),
  remove: (id) => axiosClient.delete(`/notifications/${id}`),
};

export default notificationApi;
