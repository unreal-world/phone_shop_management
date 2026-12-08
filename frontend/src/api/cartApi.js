import axiosClient from './axiosClient';

const cartApi = {
  getCart: () => axiosClient.get('/cart'),
  addItem: (productId, quantity = 1) => axiosClient.post('/cart/items', { productId, quantity }),
  updateItem: (productId, quantity) => axiosClient.put(`/cart/items/${productId}`, { quantity }),
  removeItem: (productId) => axiosClient.delete(`/cart/items/${productId}`),
  previewDiscount: (code) => axiosClient.get('/cart/discount-preview', { params: { code } }),
};

export default cartApi;
