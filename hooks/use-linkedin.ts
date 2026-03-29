'use client';

import { useState, useCallback, useEffect } from 'react';
import { useBenchmarkStore } from '@/stores/benchmark-store';

export function useLinkedIn() {
  const { linkedinConnected, setLinkedinConnected } = useBenchmarkStore();
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Check LinkedIn session status
  const checkStatus = useCallback(async () => {
    try {
      const response = await fetch('/api/linkedin/status');
      const data = await response.json();
      setLinkedinConnected(data.connected);
      return data.connected;
    } catch {
      setLinkedinConnected(false);
      return false;
    }
  }, [setLinkedinConnected]);

  // Trigger LinkedIn login via Playwright
  const login = useCallback(async () => {
    setIsLoggingIn(true);
    setError(null);

    try {
      const response = await fetch('/api/linkedin/login', { method: 'POST' });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Login failed');
      }

      setLinkedinConnected(true);
      return true;
    } catch (err: any) {
      setError(err.message);
      setLinkedinConnected(false);
      return false;
    } finally {
      setIsLoggingIn(false);
    }
  }, [setLinkedinConnected]);

  // Check status on mount
  useEffect(() => {
    checkStatus();
  }, [checkStatus]);

  return {
    isConnected: linkedinConnected,
    isLoggingIn,
    error,
    login,
    checkStatus,
  };
}
