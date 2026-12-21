import { axiosClient } from './axiosClient.js';

export const fetchFlashcards = async (params = {}) => {
  const { data } = await axiosClient.get('/flashcards', { params });
  return data.data || [];
};

export const createFlashcard = async (payload) => {
  const { data } = await axiosClient.post('/flashcards', payload);
  return data.data;
};

export const generateAndSaveFlashcards = async (payload) => {
  const { data } = await axiosClient.post('/flashcards/generate', payload, {
    timeout: 45000,
  });
  return data.data || [];
};

export const updateFlashcard = async (id, payload) => {
  const { data } = await axiosClient.patch(`/flashcards/${id}`, payload);
  return data.data;
};

export const deleteFlashcard = async (id) => {
  await axiosClient.delete(`/flashcards/${id}`);
};
