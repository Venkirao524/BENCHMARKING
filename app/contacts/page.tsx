'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { FileDropzone } from '@/components/upload/file-dropzone';
import { FilePreview } from '@/components/upload/file-preview';
import { useLinkedIn } from '@/hooks/use-linkedin';

type Phase = 'upload' | 'preview' | 'processing' | 'done' | 'error';

interface LogEntry {
  time: string;
  message: string;
  type: 'info' | 'success' | 'error' | 'progress';
}

export default function ContactsPage() {
  const { isConnected: linkedinConnected, isLoggingIn, login, error: linkedinError } = useLinkedIn();

  const [phase, setPhase] = useState<Phase>('upload');
  const [uploadedData, setUploadedData] = useState<any>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [progress, setProgress] = useState(0);
  const [currentRecord, setCurrentRecord] = useState('');
  const [currentField, setCurrentField] = useState('');
  const [completed, setCompleted] = useState(0);
  const [failed, setFailed] = useState(0);
  const [total, setTotal] = useState(0);
  const logEndRef = useRef<HTMLDivElement>(null);

  const addLog = (message: string, type: LogEntry['type'] = 'info') => {
    const time = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, { time, message, type }]);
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
      const response = await fetch('/api/contacts/upload', { method: 'POST', body: formData });
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Upload failed');
      }
      const data = await response.json();
      setUploadedData(data);
      setTotal(data.totalRecords);
      setPhase('preview');
      addLog(`Uploaded ${file.name} — ${data.totalRecords} contacts found`, 'success');
    } catch (err: any) {
      setError(err.message);
      addLog(`Upload error: ${err.message}`, 'error');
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
    addLog(`Starting benchmarking for ${total} contacts...`, 'info');

    const evtSource = new EventSource('/api/contacts/benchmark');

    evtSource.onopen = () => {
      addLog('Connected to processing server', 'success');
    };

    evtSource.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        const { type, data } = parsed;

        switch (type) {
          case 'batch_start':
            addLog(`Batch ${(data.batchIndex || 0) + 1}/${data.totalBatches} started`, 'info');
            break;
          case 'batch_complete':
            addLog(`Batch ${(data.batchIndex || 0) + 1} completed`, 'success');
            break;
          case 'record_start':
            setCurrentRecord(data.recordName || data.recordId || '');
            addLog(`Processing: ${data.recordName || data.recordId}`, 'info');
            break;
          case 'record_complete':
            setCompleted(prev => {
              const newVal = prev + 1;
              setProgress(Math.round((newVal / total) * 100));
              return newVal;
            });
            addLog(`Completed: ${data.recordId}`, 'success');
            break;
          case 'record_failed':
            setFailed(prev => prev + 1);
            addLog(`Failed: ${data.recordId} — ${data.error || 'Unknown'}`, 'error');
            break;
          case 'progress_update':
            if (data.currentField) setCurrentField(data.currentField);
            if (data.progress > 0) setProgress(data.progress);
            break;
          case 'all_complete':
            setProgress(100);
            setPhase('done');
            addLog('All contacts processed!', 'success');
            evtSource.close();
            break;
          case 'error':
            setError(data.error);
            addLog(`Error: ${data.error}`, 'error');
            evtSource.close();
            break;
        }
      } catch (e) {
        console.error('SSE parse error:', e);
      }
    };

    evtSource.onerror = () => {
      if (evtSource.readyState === 2 && phase !== 'done') {
        setPhase('done');
        addLog('Processing stream ended', 'info');
      }
    };
  };

  const downloadResults = async () => {
    try {
      const response = await fetch('/api/contacts/download');
      if (!response.ok) throw new Error('Download failed');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'contacts-benchmarking-results.xlsx';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      addLog('Downloaded results XLSX', 'success');
    } catch (err: any) {
      addLog(`Download error: ${err.message}`, 'error');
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
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Contact Benchmarking</h1>
          <p className="text-slate-500 text-sm mt-1">
            Upload contacts list, validate via LinkedIn & approved sources in batches of 10
          </p>
        </div>
        <Link href="/contacts/rules">
          <Button variant="outline" size="sm">View Rules</Button>
        </Link>
      </div>

      {/* LinkedIn Status */}
      <Card>
        <CardContent className="py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-lg">&#128279;</span>
              <div>
                <p className="text-sm font-medium">LinkedIn Browser (Playwright)</p>
                <p className="text-xs text-slate-500">Required for contact LinkedIn validation</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant={linkedinConnected ? 'default' : 'secondary'} className={linkedinConnected ? 'bg-green-100 text-green-800' : ''}>
                {linkedinConnected ? 'Connected' : 'Disconnected'}
              </Badge>
              {!linkedinConnected && (
                <Button size="sm" onClick={login} disabled={isLoggingIn}>
                  {isLoggingIn ? 'Opening browser...' : 'Login to LinkedIn'}
                </Button>
              )}
            </div>
          </div>
          {linkedinError && <p className="text-xs text-red-500 mt-2">{linkedinError}</p>}
        </CardContent>
      </Card>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">
          {error}
        </div>
      )}

      {/* Upload */}
      {phase === 'upload' && (
        <FileDropzone
          onFileSelected={handleFileSelected}
          disabled={isUploading}
          label={isUploading ? 'Parsing file...' : 'Drop your contacts XLSX file here or click to browse'}
        />
      )}

      {/* Preview */}
      {phase === 'preview' && uploadedData && (
        <div className="space-y-4">
          <FilePreview
            records={uploadedData.records}
            type="contacts"
            totalRecords={uploadedData.totalRecords}
            rawHeaders={uploadedData.rawHeaders}
            unmappedHeaders={uploadedData.unmappedHeaders}
          />
          <Button onClick={startBenchmark} size="lg">
            Start Benchmarking ({total} contacts)
          </Button>
        </div>
      )}

      {/* Processing / Done */}
      {(phase === 'processing' || phase === 'done') && (
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">Processing Status</CardTitle>
                <div className="flex gap-2">
                  <Badge variant="outline" className="bg-green-50 text-green-700">{completed} done</Badge>
                  {failed > 0 && <Badge variant="outline" className="bg-red-50 text-red-700">{failed} failed</Badge>}
                  <Badge variant="secondary">{total} total</Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-slate-600">
                    {phase === 'done' ? 'Complete!' : currentRecord ? `Processing: ${currentRecord}` : 'Starting...'}
                  </span>
                  <span className="font-mono font-medium">{progress}%</span>
                </div>
                <Progress value={progress} className="h-3" />
              </div>
              {currentField && phase === 'processing' && (
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                  {currentField}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Live Log */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                Activity Log
                {phase === 'processing' && <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-slate-950 rounded-md p-3 h-64 overflow-y-auto font-mono text-xs">
                {logs.map((log, i) => (
                  <div key={i} className="py-0.5">
                    <span className="text-slate-500">[{log.time}]</span>{' '}
                    <span className={
                      log.type === 'success' ? 'text-green-400' :
                      log.type === 'error' ? 'text-red-400' :
                      log.type === 'progress' ? 'text-blue-400' :
                      'text-slate-300'
                    }>{log.message}</span>
                  </div>
                ))}
                <div ref={logEndRef} />
              </div>
            </CardContent>
          </Card>

          {phase === 'done' && (
            <div className="flex gap-3">
              <Button onClick={downloadResults}>Download XLSX Results</Button>
              <Button variant="outline" onClick={startNew}>Start New</Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
