'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { FileDropzone } from '@/components/upload/file-dropzone';
import { FilePreview } from '@/components/upload/file-preview';

type Phase = 'upload' | 'preview' | 'processing' | 'done' | 'error';

interface LogEntry {
  time: string;
  message: string;
  type: 'info' | 'success' | 'error' | 'ai' | 'step';
}

export default function AccountsPage() {
  const [phase, setPhase] = useState<Phase>('upload');
  const [uploadedData, setUploadedData] = useState<any>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [progress, setProgress] = useState(0);
  const [currentRecord, setCurrentRecord] = useState('');
  const [completed, setCompleted] = useState(0);
  const [failed, setFailed] = useState(0);
  const [total, setTotal] = useState(0);
  const logEndRef = useRef<HTMLDivElement>(null);

  const addLog = (message: string, type: LogEntry['type'] = 'info') => {
    const time = new Date().toLocaleTimeString();
    setLogs(prev => [...prev.slice(-500), { time, message, type }]);
  };

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const handleFileSelected = async (file: File) => {
    setIsUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch('/api/accounts/upload', { method: 'POST', body: formData });
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Upload failed');
      }
      const data = await response.json();
      setUploadedData(data);
      setTotal(data.totalRecords);
      setPhase('preview');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const startBenchmark = () => {
    setPhase('processing');
    setLogs([]);
    setCompleted(0);
    setFailed(0);
    setProgress(0);
    addLog(`Starting benchmarking for ${total} accounts...`, 'step');

    const evtSource = new EventSource('/api/accounts/benchmark');

    evtSource.onopen = () => {
      addLog('Connected to Claude CLI', 'success');
    };

    evtSource.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        const { type, data } = parsed;

        switch (type) {
          case 'batch_start':
            addLog(`--- Batch ${(data.batchIndex || 0) + 1}/${data.totalBatches} ---`, 'step');
            break;
          case 'batch_complete':
            addLog(`--- Batch ${(data.batchIndex || 0) + 1} complete ---`, 'success');
            break;
          case 'record_start':
            setCurrentRecord(data.recordName || data.recordId || '');
            addLog(`\n>>> ${data.recordName || data.recordId}`, 'step');
            break;
          case 'record_complete':
            setCompleted(prev => {
              const newVal = prev + 1;
              setProgress(Math.round((newVal / total) * 100));
              return newVal;
            });
            addLog(`Completed`, 'success');
            break;
          case 'record_failed':
            setFailed(prev => prev + 1);
            addLog(`FAILED: ${data.error || 'Unknown error'}`, 'error');
            break;
          case 'progress_update':
            if (data.currentField) {
              // Show Claude's streaming output as AI thinking
              const field = data.currentField;
              if (field.length > 5 && !field.startsWith('AI Validation') && !field.startsWith('Source Discovery')) {
                addLog(field, 'ai');
              } else {
                addLog(field, 'info');
              }
            }
            if (data.progress > 0) setProgress(data.progress);
            break;
          case 'all_complete':
            setProgress(100);
            setPhase('done');
            addLog('\nAll accounts processed!', 'success');
            evtSource.close();
            break;
          case 'error':
            setError(data.error);
            addLog(`ERROR: ${data.error}`, 'error');
            setPhase('error');
            evtSource.close();
            break;
        }
      } catch (e) {
        console.error('SSE parse error:', e);
      }
    };

    evtSource.onerror = () => {
      if (evtSource.readyState === 2) {
        if (phase === 'processing') {
          setPhase('done');
          addLog('Stream ended', 'info');
        }
      }
    };
  };

  const downloadResults = async () => {
    try {
      const response = await fetch('/api/accounts/download');
      if (!response.ok) throw new Error('Download failed');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'accounts-benchmarking-results.xlsx';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const startNew = () => {
    setPhase('upload');
    setUploadedData(null);
    setLogs([]);
    setProgress(0);
    setCompleted(0);
    setFailed(0);
    setError(null);
    setCurrentRecord('');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Account Benchmarking</h1>
          <p className="text-slate-500 text-sm mt-1">
            Upload accounts list, validate against approved sources in batches of 10
          </p>
        </div>
        <Link href="/accounts/rules">
          <Button variant="outline" size="sm">View Rules</Button>
        </Link>
      </div>

      {error && phase !== 'processing' && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">
          {error}
        </div>
      )}

      {/* Upload */}
      {phase === 'upload' && (
        <FileDropzone
          onFileSelected={handleFileSelected}
          disabled={isUploading}
          label={isUploading ? 'Parsing file...' : 'Drop your accounts XLSX file here or click to browse'}
        />
      )}

      {/* Preview */}
      {phase === 'preview' && uploadedData && (
        <div className="space-y-4">
          <FilePreview
            records={uploadedData.records}
            type="accounts"
            totalRecords={uploadedData.totalRecords}
            rawHeaders={uploadedData.rawHeaders}
            unmappedHeaders={uploadedData.unmappedHeaders}
          />
          <Button onClick={startBenchmark} size="lg">
            Start Benchmarking ({total} accounts)
          </Button>
        </div>
      )}

      {/* Processing / Done */}
      {(phase === 'processing' || phase === 'done' || phase === 'error') && (
        <div className="space-y-4">
          {/* Progress Bar */}
          <Card>
            <CardContent className="py-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {phase === 'processing' && (
                    <div className="w-3 h-3 rounded-full bg-blue-500 animate-pulse" />
                  )}
                  <span className="text-sm font-medium">
                    {phase === 'done' ? 'Complete!' : phase === 'error' ? 'Error' : currentRecord || 'Starting...'}
                  </span>
                </div>
                <div className="flex gap-2">
                  <Badge variant="outline" className="bg-green-50 text-green-700 font-mono">{completed}/{total}</Badge>
                  {failed > 0 && <Badge variant="outline" className="bg-red-50 text-red-700">{failed} failed</Badge>}
                  <span className="font-mono text-sm font-bold">{progress}%</span>
                </div>
              </div>
              <Progress value={progress} className="h-2" />
            </CardContent>
          </Card>

          {/* Live Processing Terminal — Claude's thinking streamed live */}
          <Card className="border-slate-800">
            <CardHeader className="pb-2 bg-slate-900 rounded-t-xl">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-slate-300 flex items-center gap-2">
                  <span className="font-mono">Claude CLI</span>
                  {phase === 'processing' && (
                    <span className="flex gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                      <span className="text-xs text-green-400">live</span>
                    </span>
                  )}
                </CardTitle>
                <span className="text-xs text-slate-500 font-mono">
                  {logs.length} events
                </span>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="bg-[#0d1117] rounded-b-xl p-4 h-[400px] overflow-y-auto font-mono text-[13px] leading-relaxed">
                {logs.map((log, i) => (
                  <div key={i} className={`py-[1px] ${log.message.startsWith('\n') ? 'mt-2' : ''}`}>
                    {log.type === 'step' ? (
                      <span className="text-yellow-400 font-bold">{log.message}</span>
                    ) : log.type === 'success' ? (
                      <span className="text-green-400">{log.message}</span>
                    ) : log.type === 'error' ? (
                      <span className="text-red-400">{log.message}</span>
                    ) : log.type === 'ai' ? (
                      <span className="text-slate-400">{log.message}</span>
                    ) : (
                      <span className="text-cyan-300">{log.message}</span>
                    )}
                  </div>
                ))}
                {phase === 'processing' && (
                  <div className="mt-1">
                    <span className="text-green-400 animate-pulse">_</span>
                  </div>
                )}
                <div ref={logEndRef} />
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          {(phase === 'done' || phase === 'error') && (
            <div className="flex gap-3">
              {phase === 'done' && (
                <Button onClick={downloadResults} size="lg">
                  Download XLSX Results
                </Button>
              )}
              <Button variant="outline" onClick={startNew}>
                Start New
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
