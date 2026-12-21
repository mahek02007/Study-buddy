import { axiosClient } from './axiosClient.js';

// --- Study Sessions (Focus Timer) ---
export const fetchStudySessions = async (params = {}) => {
  const { data } = await axiosClient.get('/study-sessions', { params });
  return data.data || [];
};

export const createStudySession = async (payload) => {
  const { data } = await axiosClient.post('/study-sessions', payload);
  return data.data;
};

export const deleteStudySession = async (id) => {
  await axiosClient.delete(`/study-sessions/${id}`);
};

// --- Reminders ---
export const fetchReminders = async (params = {}) => {
  const { data } = await axiosClient.get('/reminders', { params });
  return data.data || [];
};

export const createReminder = async (payload) => {
  const { data } = await axiosClient.post('/reminders', payload);
  return data.data;
};

export const updateReminder = async (id, payload) => {
  const { data } = await axiosClient.patch(`/reminders/${id}`, payload);
  return data.data;
};

export const deleteReminder = async (id) => {
  await axiosClient.delete(`/reminders/${id}`);
};

// --- Analytics ---
export const fetchAnalyticsOverview = async () => {
  const { data } = await axiosClient.get('/analytics/overview');
  return data.data;
};
