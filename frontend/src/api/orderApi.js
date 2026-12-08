import axiosClient from './axiosClient';

const orderApi = {
  createOrder: (data) => axiosClient.post('/orders', data),
  getMyOrders: () => axiosClient.get('/orders/my'),
  getAllOrders: (params) => axiosClient.get('/orders', { params }),
  updateStatus: (id, status) => axiosClient.put(`/orders/${id}/status`, { status }),
};

export default orderApi;
