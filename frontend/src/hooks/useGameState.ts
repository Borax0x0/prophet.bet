'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchState, fetchHealth, GameState, HealthStatus } from '@/lib/api';

export function useGameState(pollInterval = 5000) {
  const [state, setState] = useState<GameState | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [newState, newHealth] = await Promise.all([
        fetchState(),
        fetchHealth()
      ]);
      setState(newState);
      setHealth(newHealth);
      setError(null);
    } catch (err) {
      setError('Failed to connect to server');
      console.error('API error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, pollInterval);
    return () => clearInterval(interval);
  }, [refresh, pollInterval]);

  return { state, health, loading, error, refresh };
}
