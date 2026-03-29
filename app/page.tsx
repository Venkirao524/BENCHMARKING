'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatsCards } from '@/components/dashboard/stats-cards';
import { useBenchmarkStore } from '@/stores/benchmark-store';

export default function Dashboard() {
  const { accountRecords, contactRecords, currentAgent } = useBenchmarkStore();

  const totalProcessed =
    accountRecords.filter(r => r.status === 'completed').length +
    contactRecords.filter(r => r.status === 'completed').length;

  const totalRecords = accountRecords.length + contactRecords.length;
  const successRate = totalRecords > 0 ? Math.round((totalProcessed / totalRecords) * 100) : 0;

  const allScores = [
    ...accountRecords.filter(r => r.qualityScore).map(r => r.qualityScore!.overall),
    ...contactRecords.filter(r => r.qualityScore).map(r => r.qualityScore!.overall),
  ];
  const avgQuality = allScores.length > 0
    ? Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length)
    : 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500 mt-1">B2B Account & Contact Data Benchmarking Platform</p>
      </div>

      <StatsCards
        stats={{
          totalProcessed,
          successRate,
          avgQuality,
          activeAgent: currentAgent,
        }}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="text-2xl">&#127970;</span>
              Account Benchmarking
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-slate-600">
              Validate company legal names, type, operating status, employee count,
              revenue, address, industry, parent structure, and website against approved sources.
            </p>
            <ul className="text-xs text-slate-500 space-y-1">
              <li>&#8226; 71-column output format</li>
              <li>&#8226; Mandatory source audit (approved/prohibited/neutral)</li>
              <li>&#8226; Special scenario handling (mergers, acquisitions, rebranding)</li>
              <li>&#8226; Batch processing: 10 accounts per batch</li>
            </ul>
            <div className="flex gap-2">
              <Link href="/accounts">
                <Button>Start Benchmarking</Button>
              </Link>
              <Link href="/accounts/rules">
                <Button variant="outline">View Rules</Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="text-2xl">&#128100;</span>
              Contact Benchmarking
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-slate-600">
              Validate LinkedIn profiles, names, job titles, employment status via
              Chrome browser scraping and approved sources.
            </p>
            <ul className="text-xs text-slate-500 space-y-1">
              <li>&#8226; 30-column output format</li>
              <li>&#8226; 3-tier LinkedIn validation (Browser, Search, Approved Sources)</li>
              <li>&#8226; Two-Signal Rule for URL verification</li>
              <li>&#8226; 8 mandatory business rules</li>
            </ul>
            <div className="flex gap-2">
              <Link href="/contacts">
                <Button>Start Benchmarking</Button>
              </Link>
              <Link href="/contacts/rules">
                <Button variant="outline">View Rules</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
