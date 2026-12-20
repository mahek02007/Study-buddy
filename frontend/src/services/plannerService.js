import { axiosClient } from './axiosClient.js';

export const fetchStudyPlans = async (params = {}) => {
  const { data } = await axiosClient.get('/study-plans', { params });
  return {
    plans: data.data || [],
    summary: data.summary || {
      totalPlannedMinutes: 0,
      totalCompletedMinutes: 0,
      completionPercentage: 0,
      counts: { planned: 0, inProgress: 0, completed: 0, missed: 0, skipped: 0 },
      byDay: [],
    },
  };
};

export const createStudyPlan = async (payload) => {
  const { data } = await axiosClient.post('/study-plans', payload);
  return data.data;
};

export const updateStudyPlan = async (id, payload) => {
  const { data } = await axiosClient.patch(`/study-plans/${id}`, payload);
  return data.data;
};

export const deleteStudyPlan = async (id) => {
  await axiosClient.delete(`/study-plans/${id}`);
};

export const generateTimetable = async (payload) => {
  const { data } = await axiosClient.post('/study-plans/generate', payload);
  return data.data;
};

export const reorganizeMissedTasks = async (payload = {}) => {
  const { data } = await axiosClient.post('/study-plans/reorganize', payload);
  return data.data;
};
