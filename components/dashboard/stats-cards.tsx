'use client';

import { Card, CardContent } from '@/components/ui/card';

interface StatsCardsProps {
  stats: {
    totalProcessed: number;
    successRate: number;
    avgQuality: number;
    activeAgent: string | null;
  };
}

export function StatsCards({ stats }: StatsCardsProps) {
  const cards = [
    {
      label: 'Total Processed',
      value: stats.totalProcessed.toString(),
      description: 'Records benchmarked',
    },
    {
      label: 'Success Rate',
      value: `${stats.successRate}%`,
      description: 'Records completed without errors',
    },
    {
      label: 'Avg Quality Score',
      value: stats.avgQuality.toString(),
      description: 'Out of 100',
    },
    {
      label: 'Active Agent',
      value: stats.activeAgent || 'None',
      description: stats.activeAgent ? 'Currently processing' : 'Ready to start',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => (
        <Card key={card.label}>
          <CardContent className="pt-6">
            <p className="text-sm text-slate-500">{card.label}</p>
            <p className="text-3xl font-bold mt-1">{card.value}</p>
            <p className="text-xs text-slate-400 mt-1">{card.description}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
