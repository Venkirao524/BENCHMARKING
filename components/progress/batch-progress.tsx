'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import type { BatchInfo } from '@/lib/types/common';

interface BatchProgressProps {
  batches: BatchInfo[];
  currentBatchIndex: number;
  totalRecords: number;
  completedRecords: number;
  failedRecords: number;
  currentRecord?: string;
  currentField?: string;
}

export function BatchProgress({
  batches,
  currentBatchIndex,
  totalRecords,
  completedRecords,
  failedRecords,
  currentRecord,
  currentField,
}: BatchProgressProps) {
  const progress = totalRecords > 0 ? Math.round((completedRecords / totalRecords) * 100) : 0;
  const inProgress = totalRecords - completedRecords - failedRecords;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium">Processing Status</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span>Batch {Math.min(currentBatchIndex + 1, batches.length)}/{batches.length}</span>
            <span className="font-medium">{progress}%</span>
          </div>
          <Progress value={progress} className="h-3" />
        </div>

        {currentRecord && (
          <div className="text-sm text-slate-600">
            <span className="font-medium">Current:</span> {currentRecord}
            {currentField && (
              <span className="text-slate-400"> — {currentField}</span>
            )}
          </div>
        )}

        <div className="flex gap-3">
          <Badge variant="default" className="bg-green-100 text-green-800 hover:bg-green-100">
            {completedRecords} done
          </Badge>
          {inProgress > 0 && (
            <Badge variant="secondary">
              {inProgress} in progress
            </Badge>
          )}
          {failedRecords > 0 && (
            <Badge variant="destructive">
              {failedRecords} failed
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
