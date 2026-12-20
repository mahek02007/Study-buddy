import { axiosClient } from './axiosClient.js';

export const fetchAiStatus = async () => {
  const { data } = await axiosClient.get('/ai/status');
  return data.data;
};

export const testAiConnectionRequest = async () => {
  const { data } = await axiosClient.post('/ai/test-connection', {}, { timeout: 35000 });
  return data.data;
};

export const generateQuizWithAiRequest = async (payload) => {
  const { data } = await axiosClient.post('/ai/generate-quiz', payload, { timeout: 40000 });
  return data.data;
};

export const evaluateAnswerWithAiRequest = async (payload) => {
  const { data } = await axiosClient.post('/ai/evaluate-answer', payload, { timeout: 35000 });
  return data.data;
};

export const askAiTutorRequest = async (payload) => {
  const { data } = await axiosClient.post('/ai/tutor', payload, { timeout: 40000 });
  return data.data;
};

export const generateNotesWithAiRequest = async (payload) => {
  const { data } = await axiosClient.post('/ai/generate-notes', payload, { timeout: 40000 });
  return data.data;
};

export const generateFlashcardsWithAiRequest = async (payload) => {
  const { data } = await axiosClient.post('/ai/generate-flashcards', payload, { timeout: 40000 });
  return data.data;
};
