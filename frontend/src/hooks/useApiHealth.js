import { useCallback, useEffect, useState } from 'react';
import { fetchApiHealth } from '../services/health.service';

export function useApiHealth() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const checkHealth = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchApiHealth();
      setHealth(response.data);
    } catch (err) {
      setError(err.message || 'Unable to reach FoodOrder API');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  return { health, loading, error, refresh: checkHealth };
}
