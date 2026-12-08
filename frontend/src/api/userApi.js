import axiosClient from './axiosClient';

const userApi = {
  updateProfile: (data) => axiosClient.put('/users/me', data),
  getMyAddresses: () => axiosClient.get('/users/me/addresses'),
};

export default userApi;
