import axiosClient from './axiosClient';

const chatApi = {
  getMyConversation: () => axiosClient.get('/chat/my'),
  getUnreadSummary: () => axiosClient.get('/chat/unread'),
  getConversations: (params) => axiosClient.get('/chat/conversations', { params }),
  getConversationMessages: (id) => axiosClient.get(`/chat/conversations/${id}/messages`),
  sendMessage: (data) => axiosClient.post('/chat/messages', data),
  markConversationRead: (id) => axiosClient.patch(`/chat/conversations/${id}/read`),
};

export default chatApi;
