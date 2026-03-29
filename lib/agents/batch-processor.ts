import type { BatchInfo, RetryRecord } from '@/lib/types/common';

export interface BatchProcessorOptions<T> {
  records: T[];
  batchSize: number;
  maxRetries: number;
  retryDelayMs: number;
  onBatchStart?: (batch: BatchInfo) => void;
  onBatchComplete?: (batch: BatchInfo) => void;
  onRecordStart?: (record: T, index: number) => void;
  onRecordComplete?: (record: T, index: number, result: any) => void;
  onRecordFailed?: (record: T, index: number, error: string) => void;
  onProgress?: (completed: number, total: number) => void;
  processRecord: (record: T, index: number) => Promise<any>;
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function processBatches<T extends { id: string }>(
  options: BatchProcessorOptions<T>
): Promise<{
  results: Map<string, any>;
  failed: RetryRecord[];
}> {
  const {
    records,
    batchSize,
    maxRetries,
    retryDelayMs,
    onBatchStart,
    onBatchComplete,
    onRecordStart,
    onRecordComplete,
    onRecordFailed,
    onProgress,
    processRecord,
  } = options;

  const results = new Map<string, any>();
  const failed: RetryRecord[] = [];
  const totalBatches = Math.ceil(records.length / batchSize);
  let completedCount = 0;

  // Process batches sequentially
  for (let batchIdx = 0; batchIdx < totalBatches; batchIdx++) {
    const batchStart = batchIdx * batchSize;
    const batchEnd = Math.min(batchStart + batchSize, records.length);
    const batchRecords = records.slice(batchStart, batchEnd);

    const batchInfo: BatchInfo = {
      batchIndex: batchIdx,
      totalBatches,
      batchSize: batchRecords.length,
      status: 'processing',
      startTime: Date.now(),
      recordIds: batchRecords.map(r => r.id),
    };

    onBatchStart?.(batchInfo);

    // Process each record in the batch
    for (let i = 0; i < batchRecords.length; i++) {
      const record = batchRecords[i];
      const globalIndex = batchStart + i;
      let attempts = 0;
      let lastError = '';
      let success = false;

      onRecordStart?.(record, globalIndex);

      while (attempts < maxRetries && !success) {
        attempts++;
        try {
          const result = await processRecord(record, globalIndex);
          results.set(record.id, result);
          completedCount++;
          success = true;
          onRecordComplete?.(record, globalIndex, result);
          onProgress?.(completedCount, records.length);
        } catch (error: any) {
          lastError = error.message || 'Unknown error';

          // Don't retry on CAPTCHA — bubble up immediately
          if (lastError === 'CAPTCHA_DETECTED') {
            throw new Error('CAPTCHA_DETECTED: LinkedIn requires manual CAPTCHA solve. Processing paused.');
          }

          if (attempts < maxRetries) {
            // Exponential backoff
            const backoff = retryDelayMs * Math.pow(2, attempts - 1);
            await delay(backoff);
          }
        }
      }

      if (!success) {
        const retryRecord: RetryRecord = {
          recordId: record.id,
          attempts,
          maxAttempts: maxRetries,
          lastError,
          status: 'queued',
        };
        failed.push(retryRecord);
        onRecordFailed?.(record, globalIndex, lastError);
        onProgress?.(completedCount, records.length);
      }
    }

    batchInfo.status = 'completed';
    batchInfo.endTime = Date.now();
    onBatchComplete?.(batchInfo);
  }

  // Auto-retry failed records in mini-batches of 5
  if (failed.length > 0) {
    const retryBatchSize = 5;
    const retryRecords = failed.filter(f => f.status === 'queued');

    for (let i = 0; i < retryRecords.length; i += retryBatchSize) {
      const retryBatch = retryRecords.slice(i, i + retryBatchSize);

      for (const retryRecord of retryBatch) {
        retryRecord.status = 'retrying';
        const originalRecord = records.find(r => r.id === retryRecord.recordId);
        if (!originalRecord) continue;

        try {
          const result = await processRecord(originalRecord, records.indexOf(originalRecord));
          results.set(retryRecord.recordId, result);
          retryRecord.status = 'resolved';
          completedCount++;
          onProgress?.(completedCount, records.length);
        } catch (error: any) {
          retryRecord.status = 'exhausted';
          retryRecord.lastError = error.message || 'Unknown error';
        }
      }
    }
  }

  return { results, failed: failed.filter(f => f.status === 'exhausted') };
}

export function createBatches<T extends { id: string }>(
  records: T[],
  batchSize: number
): BatchInfo[] {
  const totalBatches = Math.ceil(records.length / batchSize);
  return Array.from({ length: totalBatches }, (_, i) => ({
    batchIndex: i,
    totalBatches,
    batchSize: Math.min(batchSize, records.length - i * batchSize),
    status: 'pending' as const,
    recordIds: records
      .slice(i * batchSize, (i + 1) * batchSize)
      .map(r => r.id),
  }));
}
