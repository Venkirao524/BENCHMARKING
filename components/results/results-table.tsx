'use client';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { StatusCell } from './status-cell';
import type { AccountRecord } from '@/lib/types/account';
import type { ContactRecord } from '@/lib/types/contact';

interface ResultsTableProps {
  records: (AccountRecord | ContactRecord)[];
  type: 'accounts' | 'contacts';
}

export function ResultsTable({ records, type }: ResultsTableProps) {
  const completedRecords = records.filter(r => r.status === 'completed' && r.output);

  if (completedRecords.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-slate-400">
          No results yet. Start benchmarking to see results.
        </CardContent>
      </Card>
    );
  }

  if (type === 'accounts') {
    return (
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium">Results</CardTitle>
            <Badge variant="secondary">{completedRecords.length} completed</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-auto max-h-[500px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">#</TableHead>
                  <TableHead className="text-xs">Company</TableHead>
                  <TableHead className="text-xs">Name</TableHead>
                  <TableHead className="text-xs">Type</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                  <TableHead className="text-xs">Employees</TableHead>
                  <TableHead className="text-xs">Revenue</TableHead>
                  <TableHead className="text-xs">Address</TableHead>
                  <TableHead className="text-xs">Industry</TableHead>
                  <TableHead className="text-xs">Parent</TableHead>
                  <TableHead className="text-xs">Website</TableHead>
                  <TableHead className="text-xs">Quality</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {completedRecords.map((record) => {
                  const r = record as AccountRecord;
                  const o = r.output!;
                  const fv = r.fieldValidations || [];

                  return (
                    <TableRow key={r.id}>
                      <TableCell className="text-xs">{o.sno}</TableCell>
                      <TableCell className="text-xs font-medium max-w-[150px] truncate">{o.companyLegalName}</TableCell>
                      <TableCell><StatusCell status={o.nameCorrect} field="Company Legal Name" reasoning={o.nameComments} source={o.nameSource} /></TableCell>
                      <TableCell><StatusCell status={o.companyTypeCorrect} field="Company Type" reasoning={o.companyTypeComments} /></TableCell>
                      <TableCell><StatusCell status={o.statusCorrect} field="Operating Status" reasoning={o.statusComments} /></TableCell>
                      <TableCell><StatusCell status={o.empCountCorrect} field="Employee Count" percentDifference={o.empPercentDifference} reasoning={o.empComments} /></TableCell>
                      <TableCell><StatusCell status={o.revCorrect} field="Revenue" percentDifference={o.revPercentDifference} reasoning={o.revComments} /></TableCell>
                      <TableCell><StatusCell status={o.streetCorrect} field="Address" reasoning={o.addressComments} /></TableCell>
                      <TableCell><StatusCell status={o.industryCorrect} field="Industry" reasoning={o.industryComments} /></TableCell>
                      <TableCell><StatusCell status={o.parentCorrect} field="Parent Structure" reasoning={o.parentComments} /></TableCell>
                      <TableCell><StatusCell status={o.websiteCorrect} field="Website" reasoning={o.websiteComments} /></TableCell>
                      <TableCell>
                        <Badge className={`text-xs ${
                          r.qualityScore?.color === 'green' ? 'bg-green-100 text-green-800' :
                          r.qualityScore?.color === 'yellow' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {r.qualityScore?.overall || 0}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Contacts table
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium">Results</CardTitle>
          <Badge variant="secondary">{completedRecords.length} completed</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border overflow-auto max-h-[500px]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">#</TableHead>
                <TableHead className="text-xs">Company</TableHead>
                <TableHead className="text-xs">Name</TableHead>
                <TableHead className="text-xs">LinkedIn</TableHead>
                <TableHead className="text-xs">First Name</TableHead>
                <TableHead className="text-xs">Last Name</TableHead>
                <TableHead className="text-xs">Job Title</TableHead>
                <TableHead className="text-xs">Employment</TableHead>
                <TableHead className="text-xs">Quality</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {completedRecords.map((record) => {
                const r = record as ContactRecord;
                const o = r.output!;

                return (
                  <TableRow key={r.id}>
                    <TableCell className="text-xs">{o.sno}</TableCell>
                    <TableCell className="text-xs font-medium max-w-[150px] truncate">{o.companyName}</TableCell>
                    <TableCell className="text-xs">{o.firstName} {o.lastName}</TableCell>
                    <TableCell><StatusCell status={o.linkedinStatus} field="LinkedIn" reasoning={o.linkedinComments} source={o.linkedinSourceUrl} /></TableCell>
                    <TableCell><StatusCell status={o.firstNameStatus} field="First Name" /></TableCell>
                    <TableCell><StatusCell status={o.lastNameStatus} field="Last Name" /></TableCell>
                    <TableCell><StatusCell status={o.jobTitleStatus} field="Job Title" reasoning={o.jobTitleComments} /></TableCell>
                    <TableCell><StatusCell status={o.currentEmployeesStatus} field="Employment" reasoning={o.employmentComments} /></TableCell>
                    <TableCell>
                      <Badge className={`text-xs ${
                        r.qualityScore?.color === 'green' ? 'bg-green-100 text-green-800' :
                        r.qualityScore?.color === 'yellow' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {r.qualityScore?.overall || 0}
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
