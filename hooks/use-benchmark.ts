'use client';

import { useState, useCallback } from 'react';
import { useBenchmarkStore } from '@/stores/benchmark-store';
import { useSSE } from './use-sse';
import type { AgentType, SSEEvent } from '@/lib/types/common';

export function useBenchmark(agentType: AgentType) {
  const store = useBenchmarkStore();
  const [isUploading, setIsUploading] = useState(false);
  const [benchmarkStarted, setBenchmarkStarted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSSEEvent = useCallback(
    (event: SSEEvent) => {
      store.addEvent(event);

      switch (event.type) {
        case 'batch_start':
          if (event.data.batchIndex !== undefined) {
            store.setCurrentBatchIndex(event.data.batchIndex);
            store.updateBatch(event.data.batchIndex, { status: 'processing', startTime: Date.now() });
          }
          break;

        case 'batch_complete':
          if (event.data.batchIndex !== undefined) {
            store.updateBatch(event.data.batchIndex, { status: 'completed', endTime: Date.now() });
          }
          break;

        case 'record_complete':
          if (event.data.recordId && event.data.result) {
            if (agentType === 'accounts') {
              store.updateAccountRecord(event.data.recordId, {
                status: 'completed',
                output: event.data.result as any,
              });
            } else {
              store.updateContactRecord(event.data.recordId, {
                status: 'completed',
                output: event.data.result as any,
              });
            }
          }
          break;

        case 'record_failed':
          if (event.data.recordId) {
            store.addFailedRecord({
              recordId: event.data.recordId,
              attempts: 1,
              maxAttempts: 3,
              lastError: event.data.error || 'Unknown error',
              status: 'queued',
            });
          }
          break;

        case 'progress_update':
          if (event.data.progress !== undefined) {
            store.setSummary({
              ...(store.summary || {
                totalRecords: store.totalRecords,
                completedRecords: 0,
                failedRecords: 0,
                retryingRecords: 0,
                currentBatch: 0,
                totalBatches: store.batches.length,
                startTime: Date.now(),
                qualityDistribution: { green: 0, yellow: 0, red: 0 },
              }),
              ...event.data,
            } as any);
          }
          break;

        case 'all_complete':
          store.setProcessing(false);
          setBenchmarkStarted(false);
          break;

        case 'error':
          setError(event.data.error || 'An error occurred');
          break;
      }
    },
    [store, agentType]
  );

  const { isConnected } = useSSE({
    url: `/api/${agentType}/benchmark`,
    onEvent: handleSSEEvent,
    enabled: benchmarkStarted,
  });

  const uploadFile = useCallback(
    async (file: File) => {
      setIsUploading(true);
      setError(null);

      try {
        const formData = new FormData();
        formData.append('file', file);

        const response = await fetch(`/api/${agentType}/upload`, {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          throw new Error(`Upload failed: ${response.statusText}`);
        }

        const data = await response.json();
        store.setUploadedFile(file.name, data.totalRecords);
        store.setCurrentAgent(agentType);

        if (agentType === 'accounts') {
          store.setAccountRecords(data.records);
        } else {
          store.setContactRecords(data.records);
        }

        // Create batch info
        const batchCount = Math.ceil(data.totalRecords / 10);
        const batches = Array.from({ length: batchCount }, (_, i) => ({
          batchIndex: i,
          totalBatches: batchCount,
          batchSize: Math.min(10, data.totalRecords - i * 10),
          status: 'pending' as const,
          recordIds: data.records
            .slice(i * 10, (i + 1) * 10)
            .map((r: any) => r.id),
        }));
        store.setBatches(batches);

        return data;
      } catch (err: any) {
        setError(err.message);
        throw err;
      } finally {
        setIsUploading(false);
      }
    },
    [agentType, store]
  );

  const startBenchmark = useCallback(() => {
    setError(null);
    store.setProcessing(true);
    setBenchmarkStarted(true);
  }, [store]);

  const downloadResults = useCallback(async () => {
    try {
      const response = await fetch(`/api/${agentType}/download`);
      if (!response.ok) throw new Error('Download failed');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${agentType}-benchmarking-results.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err: any) {
      setError(err.message);
    }
  }, [agentType]);

  const retryFailed = useCallback(async () => {
    try {
      const response = await fetch(`/api/${agentType}/benchmark?retry=true`);
      if (!response.ok) throw new Error('Retry failed');
      store.setProcessing(true);
      setBenchmarkStarted(true);
    } catch (err: any) {
      setError(err.message);
    }
  }, [agentType, store]);

  return {
    uploadFile,
    startBenchmark,
    downloadResults,
    retryFailed,
    isUploading,
    isProcessing: store.isProcessing,
    isConnected,
    error,
    summary: store.summary,
    batches: store.batches,
    currentBatchIndex: store.currentBatchIndex,
    failedRecords: store.failedRecords,
  };
}
