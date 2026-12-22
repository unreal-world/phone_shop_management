import axiosClient from './axiosClient';

const userApi = {
  updateProfile: (data) => axiosClient.put('/users/me', data),
  getMyAddresses: () => axiosClient.get('/users/me/addresses'),
  getStaffList: (params) => axiosClient.get('/users/staff', { params }),
  createStaff: (data) => axiosClient.post('/users/staff', data),
  updateStaff: (id, data) => axiosClient.put(`/users/staff/${id}`, data),
  toggleStaffStatus: (id, isActive) => axiosClient.patch(`/users/staff/${id}/status`, { isActive }),
  deleteStaff: (id) => axiosClient.delete(`/users/staff/${id}`),
};

export default userApi;
