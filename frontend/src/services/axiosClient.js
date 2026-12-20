import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

export const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const extractApiError = (error, fallback = 'Something went wrong. Please try again.') => {
  const payload = error?.response?.data;
  const message = payload?.error?.message || payload?.message;
  const details = Array.isArray(payload?.error?.details) ? payload.error.details : [];

  if (details.length > 0) {
    return {
      message: message || fallback,
      details,
      fieldErrors: details.reduce((acc, item) => {
        if (item.field) acc[item.field] = item.message;
        return acc;
      }, {}),
    };
  }

  if (error?.code === 'ECONNABORTED') {
    return {
      message: 'Request timed out. Please check that the backend server is running.',
      details: [],
      fieldErrors: {},
    };
  }

  if (!error?.response) {
    return {
      message: 'Unable to reach the backend server. Ensure Express API is running on port 5000.',
      details: [],
      fieldErrors: {},
    };
  }

  return {
    message: message || fallback,
    details: [],
    fieldErrors: {},
  };
};
