'use client';

import { useCallback, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface FileDropzoneProps {
  onFileSelected: (file: File) => void;
  accept?: string;
  disabled?: boolean;
  label?: string;
}

export function FileDropzone({
  onFileSelected,
  accept = '.xlsx,.xls',
  disabled = false,
  label = 'Drop your XLSX file here or click to browse',
}: FileDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragging(true);
    } else if (e.type === 'dragleave') {
      setIsDragging(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      if (disabled) return;

      const files = e.dataTransfer.files;
      if (files && files.length > 0) {
        const file = files[0];
        if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
          setFileName(file.name);
          onFileSelected(file);
        }
      }
    },
    [onFileSelected, disabled]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files && files.length > 0) {
        setFileName(files[0].name);
        onFileSelected(files[0]);
      }
    },
    [onFileSelected]
  );

  return (
    <Card
      className={cn(
        'border-2 border-dashed transition-all cursor-pointer',
        isDragging && 'border-blue-500 bg-blue-50',
        disabled && 'opacity-50 cursor-not-allowed',
        !isDragging && !disabled && 'border-slate-300 hover:border-slate-400'
      )}
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
    >
      <CardContent className="flex flex-col items-center justify-center py-12">
        <div className="text-4xl mb-4">
          {fileName ? '\u2705' : '\uD83D\uDCC1'}
        </div>
        <p className="text-sm text-slate-600 text-center">
          {fileName || label}
        </p>
        {fileName && (
          <p className="text-xs text-slate-400 mt-1">{fileName}</p>
        )}
        <input
          type="file"
          accept={accept}
          onChange={handleFileInput}
          disabled={disabled}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          style={{ position: 'absolute' }}
        />
      </CardContent>
    </Card>
  );
}
