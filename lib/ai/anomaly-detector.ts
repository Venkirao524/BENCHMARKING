import type { AnomalyFlag } from '@/lib/types/common';
import type { AccountInput } from '@/lib/types/account';
import type { ContactInput } from '@/lib/types/contact';

// Industry baseline data (approximate medians)
const INDUSTRY_BASELINES: Record<string, { medianEmployees: number; medianRevenue: number }> = {
  'technology': { medianEmployees: 500, medianRevenue: 50000 },
  'software': { medianEmployees: 300, medianRevenue: 30000 },
  'healthcare': { medianEmployees: 1000, medianRevenue: 100000 },
  'financial services': { medianEmployees: 2000, medianRevenue: 500000 },
  'retail': { medianEmployees: 5000, medianRevenue: 200000 },
  'manufacturing': { medianEmployees: 3000, medianRevenue: 150000 },
  'education': { medianEmployees: 500, medianRevenue: 20000 },
  'government': { medianEmployees: 1000, medianRevenue: 50000 },
  'energy': { medianEmployees: 2000, medianRevenue: 300000 },
  'telecommunications': { medianEmployees: 1500, medianRevenue: 200000 },
  'consulting': { medianEmployees: 200, medianRevenue: 20000 },
  'default': { medianEmployees: 500, medianRevenue: 50000 },
};

function getBaseline(industry?: string): { medianEmployees: number; medianRevenue: number } {
  if (!industry) return INDUSTRY_BASELINES['default'];
  const key = industry.toLowerCase();
  for (const [ind, baseline] of Object.entries(INDUSTRY_BASELINES)) {
    if (key.includes(ind)) return baseline;
  }
  return INDUSTRY_BASELINES['default'];
}

function calculateZScore(value: number, median: number): number {
  // Simplified Z-score using MAD (median absolute deviation)
  const estimatedStd = median * 0.5; // rough approximation
  if (estimatedStd === 0) return 0;
  return Math.abs(value - median) / estimatedStd;
}

export function detectAccountAnomalies(
  input: AccountInput,
  actualData: Partial<AccountInput>
): AnomalyFlag[] {
  const anomalies: AnomalyFlag[] = [];
  const baseline = getBaseline(input.industry);

  // Revenue outlier detection
  if (input.revenueUsd && actualData.revenueUsd) {
    const zScore = calculateZScore(actualData.revenueUsd, baseline.medianRevenue);
    if (zScore > 2.5) {
      anomalies.push({
        field: 'revenue',
        type: 'outlier',
        severity: zScore > 4 ? 'high' : 'medium',
        description: `Revenue (${actualData.revenueUsd}K USD) is ${zScore.toFixed(1)} standard deviations from industry median (${baseline.medianRevenue}K)`,
        zScore,
      });
    }

    // Spike detection (difference between input and actual)
    const percentDiff = Math.abs(input.revenueUsd - actualData.revenueUsd) / Math.max(input.revenueUsd, 1) * 100;
    if (percentDiff > 300) {
      anomalies.push({
        field: 'revenue',
        type: 'spike',
        severity: 'high',
        description: `Revenue difference of ${percentDiff.toFixed(0)}% between input (${input.revenueUsd}K) and actual (${actualData.revenueUsd}K)`,
      });
    }
  }

  // Employee count anomalies
  if (input.employeeCount && actualData.employeeCount) {
    const zScore = calculateZScore(actualData.employeeCount, baseline.medianEmployees);
    if (zScore > 2.5) {
      anomalies.push({
        field: 'employees',
        type: 'outlier',
        severity: zScore > 4 ? 'high' : 'medium',
        description: `Employee count (${actualData.employeeCount}) is ${zScore.toFixed(1)} standard deviations from industry median (${baseline.medianEmployees})`,
        zScore,
      });
    }

    const percentDiff = Math.abs(input.employeeCount - actualData.employeeCount) / Math.max(input.employeeCount, 1) * 100;
    if (percentDiff > 300) {
      anomalies.push({
        field: 'employees',
        type: 'spike',
        severity: 'high',
        description: `Employee count difference of ${percentDiff.toFixed(0)}% between input (${input.employeeCount}) and actual (${actualData.employeeCount})`,
      });
    }
  }

  // Address inconsistency
  if (input.country && input.industry) {
    const countryLower = input.country.toLowerCase();
    const industryLower = input.industry.toLowerCase();

    // Flag if industry suggests specific geography but address doesn't match
    if (industryLower.includes('oil') && !['usa', 'us', 'uae', 'saudi', 'uk', 'norway', 'canada'].some(c => countryLower.includes(c))) {
      anomalies.push({
        field: 'address',
        type: 'inconsistency',
        severity: 'low',
        description: `Oil industry company headquartered in ${input.country} — verify HQ location`,
      });
    }
  }

  return anomalies;
}

export function detectContactAnomalies(
  input: ContactInput,
  linkedinData?: { connectionCount: string; headline?: string; profileAge?: string }
): AnomalyFlag[] {
  const anomalies: AnomalyFlag[] = [];

  // Suspicious LinkedIn profile
  if (linkedinData) {
    const connections = parseInt(linkedinData.connectionCount) || 0;

    if (connections < 10) {
      anomalies.push({
        field: 'linkedin',
        type: 'suspicious',
        severity: 'medium',
        description: `Very low connection count (${connections}). Profile may be fake or inactive.`,
      });
    }

    // Generic headline detection
    if (linkedinData.headline) {
      const genericHeadlines = [
        'looking for opportunities', '--', 'n/a', 'professional',
        'seeking new opportunities', 'open to work',
      ];
      if (genericHeadlines.some(g => linkedinData.headline!.toLowerCase().includes(g))) {
        anomalies.push({
          field: 'linkedin',
          type: 'suspicious',
          severity: 'low',
          description: 'Generic LinkedIn headline — may indicate inactive or transitioning profile.',
        });
      }
    }
  }

  // Title inflation detection
  if (input.jobTitle) {
    const cSuitePattern = /\b(ceo|cto|cfo|coo|cio|cmo|chief)\b/i;
    const juniorPattern = /\b(junior|jr|intern|trainee|entry|associate)\b/i;

    if (cSuitePattern.test(input.jobTitle) && juniorPattern.test(input.jobTitle)) {
      anomalies.push({
        field: 'jobTitle',
        type: 'inconsistency',
        severity: 'high',
        description: `Title "${input.jobTitle}" contains both C-suite and junior indicators — suspicious.`,
      });
    }
  }

  return anomalies;
}
