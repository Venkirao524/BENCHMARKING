'use client';

import { useEffect, useRef, useState } from 'react';
import type { SSEEvent } from '@/lib/types/common';

interface UseSSEOptions {
  url: string;
  onEvent?: (event: SSEEvent) => void;
  onError?: (error: Event) => void;
  onOpen?: () => void;
  enabled?: boolean;
}

export function useSSE({ url, onEvent, onError, onOpen, enabled = true }: UseSSEOptions) {
  const eventSourceRef = useRef<EventSource | null>(null);
  const onEventRef = useRef(onEvent);
  const onErrorRef = useRef(onError);
  const onOpenRef = useRef(onOpen);
  const [isConnected, setIsConnected] = useState(false);
  const [lastEvent, setLastEvent] = useState<SSEEvent | null>(null);

  // Keep refs updated without triggering reconnections
  onEventRef.current = onEvent;
  onErrorRef.current = onError;
  onOpenRef.current = onOpen;

  useEffect(() => {
    if (!enabled) {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
        setIsConnected(false);
      }
      return;
    }

    // Don't create duplicate connections
    if (eventSourceRef.current) return;

    console.log('[SSE] Connecting to', url);
    const eventSource = new EventSource(url);
    eventSourceRef.current = eventSource;

    eventSource.onopen = () => {
      console.log('[SSE] Connected');
      setIsConnected(true);
      onOpenRef.current?.();
    };

    eventSource.onmessage = (event) => {
      try {
        const parsed: SSEEvent = JSON.parse(event.data);
        console.log('[SSE] Event:', parsed.type, parsed.data);
        setLastEvent(parsed);
        onEventRef.current?.(parsed);
      } catch (e) {
        console.error('[SSE] Parse error:', event.data);
      }
    };

    eventSource.onerror = (error) => {
      console.log('[SSE] Error/closed, readyState:', eventSource.readyState);
      // readyState 2 = CLOSED (stream ended normally)
      if (eventSource.readyState === 2) {
        setIsConnected(false);
        eventSourceRef.current = null;
      }
      onErrorRef.current?.(error);
    };

    return () => {
      console.log('[SSE] Cleanup');
      eventSource.close();
      eventSourceRef.current = null;
      setIsConnected(false);
    };
  }, [url, enabled]);

  const disconnect = () => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
      setIsConnected(false);
    }
  };

  return { isConnected, lastEvent, disconnect };
}
