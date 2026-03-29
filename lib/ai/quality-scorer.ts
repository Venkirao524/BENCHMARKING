import type { FieldQualityScore, RecordQualityScore, QualityColor, FieldValidation, AnomalyFlag } from '@/lib/types/common';

const WEIGHTS = {
  sourceCount: 0.30,
  sourceRecency: 0.25,
  consistency: 0.25,
  anomalyFlags: 0.20,
};

function getColor(score: number): QualityColor {
  if (score >= 80) return 'green';
  if (score >= 50) return 'yellow';
  return 'red';
}

function scoreSourceCount(validations: FieldValidation[]): number {
  const withSources = validations.filter(v => v.source?.url);
  if (validations.length === 0) return 0;

  const ratio = withSources.length / validations.length;

  // Bonus for approved sources
  const approvedCount = withSources.filter(v => v.source?.type === 'approved').length;
  const approvedBonus = approvedCount / Math.max(withSources.length, 1) * 20;

  return Math.min(100, ratio * 80 + approvedBonus);
}

function scoreSourceRecency(validations: FieldValidation[]): number {
  // Higher score for more recent sources
  // This is a simplified version — in production, would check actual dates
  const withSources = validations.filter(v => v.source?.url);
  if (withSources.length === 0) return 30;

  // Approximate: if we have sources, assume moderate recency
  // Full implementation would parse dates from source content
  const baseScore = 70;
  return baseScore;
}

function scoreConsistency(validations: FieldValidation[]): number {
  let score = 100;

  // Check for inconsistencies
  const statuses = validations.map(v => v.status);

  // All Not Found is consistent but low quality
  if (statuses.every(s => s === 'Not Found')) return 40;

  // All Correct is ideal
  if (statuses.every(s => s === 'Correct')) return 100;

  // Mix of statuses — check for specific inconsistencies
  const hasCorrectEmployment = validations.find(v => v.field === 'Employment Status' && v.status === 'Correct');
  const hasIncorrectTitle = validations.find(v => v.field === 'Job Title' && v.status === 'Incorrect');

  // Employment Correct but Title Incorrect — might be okay (title changed)
  if (hasCorrectEmployment && hasIncorrectTitle) {
    score -= 10;
  }

  // Employment Not Found but other fields Correct — inconsistent
  const employmentNotFound = validations.find(v => v.field === 'Employment Status' && v.status === 'Not Found');
  const otherCorrect = validations.some(v => v.field !== 'Employment Status' && v.status === 'Correct');
  if (employmentNotFound && otherCorrect) {
    score -= 30;
  }

  // Count incorrect fields
  const incorrectCount = statuses.filter(s => s === 'Incorrect').length;
  score -= incorrectCount * 10;

  return Math.max(0, Math.min(100, score));
}

function scoreAnomalies(anomalies: AnomalyFlag[]): number {
  if (anomalies.length === 0) return 100;

  let deductions = 0;
  for (const anomaly of anomalies) {
    switch (anomaly.severity) {
      case 'high': deductions += 30; break;
      case 'medium': deductions += 15; break;
      case 'low': deductions += 5; break;
    }
  }

  return Math.max(0, 100 - deductions);
}

export function calculateFieldQualityScore(
  validation: FieldValidation,
  anomalies: AnomalyFlag[]
): FieldQualityScore {
  const fieldAnomalies = anomalies.filter(a => a.field === validation.field);

  const factors = {
    sourceCount: validation.source?.url ? 90 : 20,
    sourceRecency: validation.source?.url ? 70 : 30,
    consistency: validation.status === 'Correct' ? 100 : validation.status === 'Incorrect' ? 40 : 20,
    anomalyFlags: scoreAnomalies(fieldAnomalies),
  };

  const score = Math.round(
    factors.sourceCount * WEIGHTS.sourceCount +
    factors.sourceRecency * WEIGHTS.sourceRecency +
    factors.consistency * WEIGHTS.consistency +
    factors.anomalyFlags * WEIGHTS.anomalyFlags
  );

  return {
    score,
    color: getColor(score),
    factors,
  };
}

export function calculateRecordQualityScore(
  validations: FieldValidation[],
  anomalies: AnomalyFlag[]
): RecordQualityScore {
  const factors = {
    sourceCount: scoreSourceCount(validations),
    sourceRecency: scoreSourceRecency(validations),
    consistency: scoreConsistency(validations),
    anomalyFlags: scoreAnomalies(anomalies),
  };

  const overall = Math.round(
    factors.sourceCount * WEIGHTS.sourceCount +
    factors.sourceRecency * WEIGHTS.sourceRecency +
    factors.consistency * WEIGHTS.consistency +
    factors.anomalyFlags * WEIGHTS.anomalyFlags
  );

  // Calculate per-field scores
  const fields: Record<string, FieldQualityScore> = {};
  for (const validation of validations) {
    fields[validation.field] = calculateFieldQualityScore(validation, anomalies);
  }

  return {
    overall,
    color: getColor(overall),
    fields,
  };
}
