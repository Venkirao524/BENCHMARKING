'use client';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface FilePreviewProps {
  records: any[];
  type: 'accounts' | 'contacts';
  totalRecords: number;
  rawHeaders?: string[];
  unmappedHeaders?: string[];
}

// All possible account input fields in display order
const ACCOUNT_COLUMNS = [
  { key: 'sno', label: '#' },
  { key: 'companyLegalName', label: 'Company Legal Name' },
  { key: 'companyType', label: 'Co. Type' },
  { key: 'tickerSymbol', label: 'Ticker Symbol' },
  { key: 'operatingStatus', label: 'Co. Status' },
  { key: 'employeeCount', label: 'Employees' },
  { key: 'revenueUsd', label: 'Revenue (USD 000s)' },
  { key: 'street', label: 'Street' },
  { key: 'city', label: 'City' },
  { key: 'state', label: 'State' },
  { key: 'zip', label: 'ZIP' },
  { key: 'country', label: 'Country' },
  { key: 'industry', label: 'Industry' },
  { key: 'parentCompanyDetails', label: 'Parent / Family Tree' },
  { key: 'websiteUrl', label: 'Website URL' },
  { key: 'phone', label: 'Phone' },
];

// All possible contact input fields in display order
const CONTACT_COLUMNS = [
  { key: 'sno', label: '#' },
  { key: 'companyName', label: 'Company Name' },
  { key: 'linkedinUrl', label: 'LinkedIn URL' },
  { key: 'firstName', label: 'First Name' },
  { key: 'lastName', label: 'Last Name' },
  { key: 'jobTitle', label: 'Job Title' },
  { key: 'employmentStatus', label: 'Employment Status' },
  { key: 'email', label: 'Email' },
];

export function FilePreview({ records, type, totalRecords, rawHeaders, unmappedHeaders }: FilePreviewProps) {
  const displayRecords = records.slice(0, 20); // Show up to 20 rows
  const columns = type === 'accounts' ? ACCOUNT_COLUMNS : CONTACT_COLUMNS;

  // Show all columns that have at least one non-empty value across all records (not just displayed ones)
  const activeColumns = columns.filter((col) =>
    records.some((r) => {
      const val = r.input?.[col.key];
      return val !== undefined && val !== null && val !== '';
    })
  );

  // Count how many mapped columns have data
  const mappedCount = activeColumns.length;
  const totalPossible = columns.length;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium">
            File Preview
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              {mappedCount}/{totalPossible} columns mapped
            </Badge>
            <Badge variant="secondary">{totalRecords} records</Badge>
          </div>
        </div>
        {/* Show header mapping info */}
        {rawHeaders && rawHeaders.length > 0 && (
          <div className="mt-2 text-xs text-slate-500">
            <span className="font-medium">File headers found:</span>{' '}
            {rawHeaders.join(' | ')}
          </div>
        )}
        {unmappedHeaders && unmappedHeaders.length > 0 && (
          <div className="mt-1 bg-yellow-50 border border-yellow-200 rounded px-3 py-2 text-xs text-yellow-700">
            <span className="font-medium">Unmapped columns ({unmappedHeaders.length}):</span>{' '}
            {unmappedHeaders.join(', ')}
            <span className="block mt-1 text-yellow-600">
              These columns were not recognized. Check if the header names match expected formats.
            </span>
          </div>
        )}
      </CardHeader>
      <CardContent>
        <div className="rounded-md border overflow-auto max-h-[500px]">
          <Table>
            <TableHeader>
              <TableRow>
                {activeColumns.map((col) => (
                  <TableHead
                    key={col.key}
                    className="text-xs whitespace-nowrap bg-slate-50 sticky top-0 font-semibold"
                  >
                    {col.label}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayRecords.map((record, i) => (
                <TableRow key={record.id || i}>
                  {activeColumns.map((col) => {
                    const value = record.input?.[col.key];
                    const displayValue =
                      value !== undefined && value !== null && value !== ''
                        ? String(value)
                        : '-';
                    const isName =
                      col.key === 'companyLegalName' || col.key === 'companyName';
                    const isUrl =
                      col.key === 'linkedinUrl' || col.key === 'websiteUrl';
                    const isEmpty = displayValue === '-';

                    return (
                      <TableCell
                        key={col.key}
                        className={`text-xs ${isName ? 'font-medium' : ''} ${
                          isUrl ? 'max-w-[250px] truncate' : ''
                        } ${isEmpty ? 'text-slate-300' : ''}`}
                        title={isUrl && !isEmpty ? displayValue : undefined}
                      >
                        {displayValue}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {totalRecords > 20 && (
          <p className="text-xs text-slate-400 mt-2 text-center">
            Showing first 20 of {totalRecords} records
          </p>
        )}
      </CardContent>
    </Card>
  );
}
