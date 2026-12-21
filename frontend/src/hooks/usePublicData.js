import { useEffect, useState, useCallback } from 'react';
import api from '../services/api';

export function usePublicData() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchPublic = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/public/home');
      setData(res.data.data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load academy data from the server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPublic();
  }, [fetchPublic]);

  return { data, loading, error, refetch: fetchPublic };
}
