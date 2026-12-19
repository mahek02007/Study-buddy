import { useCallback, useEffect, useState } from 'react';
import { fetchBackendHealth } from '../services/healthService.js';

export const useHealthCheck = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchBackendHealth();
      setData(result);
    } catch (err) {
      setData(null);
      setError(err.message || 'Unable to connect to the backend API.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { data, loading, error, refresh };
};
