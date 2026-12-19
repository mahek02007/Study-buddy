import { apiRequest } from './apiClient.js';

export const fetchBackendHealth = () => apiRequest('/health');
