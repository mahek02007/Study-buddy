import { useCallback, useState } from 'react';
import { extractApiError } from '../services/axiosClient.js';

export const useAiAction = (asyncFn) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isRateLimited, setIsRateLimited] = useState(false);

  const execute = useCallback(
    async (...args) => {
      setLoading(true);
      setError('');
      setIsRateLimited(false);
      try {
        const result = await asyncFn(...args);
        setData(result);
        return result;
      } catch (err) {
        const status = err?.response?.status;
        setIsRateLimited(status === 429);
        const parsed = extractApiError(err, 'AI request failed. Please try again.');
        setError(parsed.message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [asyncFn],
  );

  const reset = useCallback(() => {
    setData(null);
    setError('');
    setIsRateLimited(false);
  }, []);

  return {
    data,
    loading,
    error,
    isRateLimited,
    execute,
    reset,
  };
};
