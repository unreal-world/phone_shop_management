import axiosClient from './axiosClient';

const aiApi = {
  getStatus: () => axiosClient.get('/ai/status'),
  chat: (data) => axiosClient.post('/ai/chat', data),
};

export default aiApi;
