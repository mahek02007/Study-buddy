import { axiosClient } from './axiosClient.js';

export const fetchQuizzes = async (params = {}) => {
  const { data } = await axiosClient.get('/quizzes', { params });
  return data.data || [];
};

export const fetchQuizById = async (id) => {
  const { data } = await axiosClient.get(`/quizzes/${id}`);
  return data.data;
};

export const generateAndSaveQuiz = async (payload) => {
  const { data } = await axiosClient.post('/quizzes/generate', payload, {
    timeout: 45000,
  });
  return data.data;
};

export const submitQuizAttempt = async (quizId, answers) => {
  const { data } = await axiosClient.post(
    `/quizzes/${quizId}/submit`,
    { answers },
    { timeout: 50000 },
  );
  return data.data;
};

export const deleteQuiz = async (id) => {
  await axiosClient.delete(`/quizzes/${id}`);
};

export const fetchQuizAttempts = async (params = {}) => {
  const { data } = await axiosClient.get('/quiz-attempts', { params });
  return data.data || [];
};

export const fetchQuizAttemptById = async (id) => {
  const { data } = await axiosClient.get(`/quiz-attempts/${id}`);
  return data.data;
};
