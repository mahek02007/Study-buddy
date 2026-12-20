import { axiosClient } from './axiosClient.js';

export const fetchBackendHealth = async () => {
  const { data } = await axiosClient.get('/health');
  return data;
};
