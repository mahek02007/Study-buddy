import { axiosClient } from './axiosClient.js';

export const registerRequest = async ({ name, email, password, educationLevel }) => {
  const { data } = await axiosClient.post('/auth/register', {
    name,
    email,
    password,
    educationLevel,
  });
  return data.data;
};

export const loginRequest = async ({ email, password }) => {
  const { data } = await axiosClient.post('/auth/login', {
    email,
    password,
  });
  return data.data;
};

export const logoutRequest = async () => {
  const { data } = await axiosClient.post('/auth/logout');
  return data;
};

export const getCurrentUserRequest = async () => {
  const { data } = await axiosClient.get('/auth/me');
  return data.data;
};
