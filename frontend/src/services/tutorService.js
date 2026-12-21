import { axiosClient } from './axiosClient.js';

export const fetchTutorConversations = async (params = {}) => {
  const { data } = await axiosClient.get('/tutor/conversations', { params });
  return data.data || [];
};

export const fetchTutorConversationById = async (id) => {
  const { data } = await axiosClient.get(`/tutor/conversations/${id}`);
  return data.data;
};

export const createTutorConversation = async (payload = {}) => {
  const { data } = await axiosClient.post('/tutor/conversations', payload);
  return data.data;
};

export const sendTutorMessage = async (conversationId, payload) => {
  const { data } = await axiosClient.post(
    `/tutor/conversations/${conversationId}/messages`,
    payload,
    { timeout: 45000 },
  );
  return data.data;
};

export const deleteTutorConversation = async (id) => {
  await axiosClient.delete(`/tutor/conversations/${id}`);
};
