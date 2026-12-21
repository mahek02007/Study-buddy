import { axiosClient } from './axiosClient.js';

export const fetchNotes = async (params = {}) => {
  const { data } = await axiosClient.get('/notes', { params });
  return data.data || [];
};

export const fetchNoteById = async (id) => {
  const { data } = await axiosClient.get(`/notes/${id}`);
  return data.data;
};

export const createNote = async (payload) => {
  const { data } = await axiosClient.post('/notes', payload);
  return data.data;
};

export const generateAndSaveNote = async (payload) => {
  const { data } = await axiosClient.post('/notes/generate', payload, {
    timeout: 45000,
  });
  return data.data;
};

export const updateNote = async (id, payload) => {
  const { data } = await axiosClient.patch(`/notes/${id}`, payload);
  return data.data;
};

export const deleteNote = async (id) => {
  await axiosClient.delete(`/notes/${id}`);
};
