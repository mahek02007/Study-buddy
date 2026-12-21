import { axiosClient } from './axiosClient.js';

export const fetchEvaluations = async (params = {}) => {
  const { data } = await axiosClient.get('/evaluations', { params });
  return data.data || [];
};

export const fetchEvaluationById = async (id) => {
  const { data } = await axiosClient.get(`/evaluations/${id}`);
  return data.data;
};

export const submitAnswerForEvaluation = async (payload) => {
  const { data } = await axiosClient.post('/evaluations', payload, {
    timeout: 45000,
  });
  return data.data;
};

export const deleteEvaluation = async (id) => {
  await axiosClient.delete(`/evaluations/${id}`);
};
