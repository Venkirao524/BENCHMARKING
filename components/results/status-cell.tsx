'use client';

import { Badge } from '@/components/ui/badge';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import type { ValidationStatus } from '@/lib/types/common';

interface StatusCellProps {
  status: ValidationStatus;
  field?: string;
  ruleApplied?: string;
  source?: string;
  confidence?: number;
  reasoning?: string;
  inputValue?: string | number;
  actualValue?: string | number;
  percentDifference?: string;
}

const statusStyles: Record<string, string> = {
  'Correct': 'bg-green-100 text-green-800 hover:bg-green-200',
  'Incorrect': 'bg-red-100 text-red-800 hover:bg-red-200',
  'Null': 'bg-gray-100 text-gray-800 hover:bg-gray-200',
  'Not Found': 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200',
};

export function StatusCell({
  status,
  field,
  ruleApplied,
  source,
  confidence,
  reasoning,
  inputValue,
  actualValue,
  percentDifference,
}: StatusCellProps) {
  const hasTooltip = field || ruleApplied || reasoning;

  const badge = (
    <Badge
      variant="secondary"
      className={`text-xs cursor-default ${statusStyles[status] || 'bg-gray-100'}`}
    >
      {status}
    </Badge>
  );

  if (!hasTooltip) return badge;

  return (
    <Tooltip>
      <TooltipTrigger>{badge}</TooltipTrigger>
      <TooltipContent className="max-w-sm">
        <div className="space-y-1.5 text-xs">
          {field && (
            <div>
              <span className="font-semibold">Field:</span> {field}
            </div>
          )}
          <div>
            <span className="font-semibold">Status:</span> {status}
          </div>
          {ruleApplied && (
            <div>
              <span className="font-semibold">Rule:</span> {ruleApplied}
            </div>
          )}
          {inputValue !== undefined && (
            <div>
              <span className="font-semibold">Input:</span> {String(inputValue)}
            </div>
          )}
          {actualValue !== undefined && (
            <div>
              <span className="font-semibold">Actual:</span> {String(actualValue)}
            </div>
          )}
          {percentDifference && (
            <div>
              <span className="font-semibold">Difference:</span> {percentDifference}
            </div>
          )}
          {source && (
            <div>
              <span className="font-semibold">Source:</span>{' '}
              <a href={source} target="_blank" rel="noopener" className="text-blue-600 underline truncate block max-w-[250px]">
                {source}
              </a>
            </div>
          )}
          {confidence !== undefined && (
            <div>
              <span className="font-semibold">Confidence:</span> {confidence}%
            </div>
          )}
          {reasoning && (
            <div className="border-t pt-1 mt-1">
              <span className="font-semibold">Reasoning:</span> {reasoning}
            </div>
          )}
        </div>
      </TooltipContent>
    </Tooltip>
  );
}
