import type { AccountRecord, AccountOutput } from '@/lib/types/account';
import type { SSEEvent } from '@/lib/types/common';
import { processBatches } from './batch-processor';
import { validateAccountBatch } from '@/lib/ai/claude-validator';
import { detectAccountAnomalies } from '@/lib/ai/anomaly-detector';
import { calculateRecordQualityScore } from '@/lib/ai/quality-scorer';
import { isProhibitedSource } from '@/lib/rules/source-lists';

const BATCH_SIZE = parseInt(process.env.BATCH_SIZE || '10');
const MAX_RETRIES = parseInt(process.env.MAX_RETRIES || '3');
const RETRY_DELAY = parseInt(process.env.RETRY_DELAY_MS || '2000');

export async function runAccountBenchmarking(
  records: AccountRecord[],
  onEvent: (event: SSEEvent) => void
): Promise<AccountRecord[]> {
  const processedRecords = [...records];

  const { results, failed } = await processBatches<AccountRecord>({
    records: processedRecords,
    batchSize: BATCH_SIZE,
    maxRetries: MAX_RETRIES,
    retryDelayMs: RETRY_DELAY,

    onBatchStart: (batch) => {
      onEvent({
        type: 'batch_start',
        data: { batchIndex: batch.batchIndex, totalBatches: batch.totalBatches },
        timestamp: Date.now(),
      });
    },

    onBatchComplete: (batch) => {
      onEvent({
        type: 'batch_complete',
        data: { batchIndex: batch.batchIndex, totalBatches: batch.totalBatches },
        timestamp: Date.now(),
      });
    },

    onRecordStart: (record) => {
      onEvent({
        type: 'record_start',
        data: { recordId: record.id, recordName: record.input.companyLegalName },
        timestamp: Date.now(),
      });
    },

    onRecordComplete: (record, index, result) => {
      onEvent({
        type: 'record_complete',
        data: { recordId: record.id, result },
        timestamp: Date.now(),
      });
    },

    onRecordFailed: (record, index, error) => {
      onEvent({
        type: 'record_failed',
        data: { recordId: record.id, error },
        timestamp: Date.now(),
      });
    },

    onProgress: (completed, total) => {
      onEvent({
        type: 'progress_update',
        data: { progress: Math.round((completed / total) * 100) },
        timestamp: Date.now(),
      });
    },

    processRecord: async (record) => {
      // Stream Claude CLI output to frontend as live text
      onEvent({
        type: 'progress_update',
        data: { recordId: record.id, currentField: 'AI Validation (Claude CLI)' },
        timestamp: Date.now(),
      });

      const validationResults = await validateAccountBatch(
        [record.input],
        [{}],
        // Stream each chunk of Claude's output to the frontend
        (chunk: string) => {
          // Send each line of Claude's thinking as a live_output event
          const lines = chunk.split('\n').filter(l => l.trim());
          for (const line of lines) {
            onEvent({
              type: 'progress_update' as any,
              data: { recordId: record.id, currentField: line.trim().slice(0, 200) },
              timestamp: Date.now(),
            });
          }
        },
      );

      const validation = validationResults[0];
      if (!validation) throw new Error('No validation result returned');

      // Anomaly Detection
      const anomalies = detectAccountAnomalies(record.input, {});

      // Quality Scoring
      const qualityScore = calculateRecordQualityScore(
        validation.fieldValidations || [],
        anomalies
      );

      // Build output
      const output: AccountOutput = {
        sno: record.input.sno,
        companyLegalName: record.input.companyLegalName,
        nameCorrect: findFieldStatus(validation.fieldValidations, 'Company Legal Name'),
        nameUpdated: findFieldUpdated(validation.fieldValidations, 'Company Legal Name'),
        nameSource: findFieldSource(validation.fieldValidations, 'Company Legal Name'),
        nameComments: findFieldReasoning(validation.fieldValidations, 'Company Legal Name'),

        isCompanyAcquired: validation.companyIdentity?.isAcquired ? 'Yes' : 'No',
        acquiredType: (validation.companyIdentity?.acquiredType as any) || '',
        acquiredSourceUrl: '',

        companyType: record.input.companyType || '',
        companyTypeCorrect: findFieldStatus(validation.fieldValidations, 'Company Type'),
        companyTypeUpdated: findFieldUpdated(validation.fieldValidations, 'Company Type'),
        companyTypeSource: findFieldSource(validation.fieldValidations, 'Company Type'),
        companyTypeComments: findFieldReasoning(validation.fieldValidations, 'Company Type'),

        tickerSymbol: record.input.tickerSymbol || '',
        tickerSourceUrl: '',

        operatingStatus: record.input.operatingStatus || '',
        statusCorrect: findFieldStatus(validation.fieldValidations, 'Operating Status'),
        statusUpdated: findFieldUpdated(validation.fieldValidations, 'Operating Status'),
        statusSource: findFieldSource(validation.fieldValidations, 'Operating Status'),
        statusComments: findFieldReasoning(validation.fieldValidations, 'Operating Status'),

        employees: record.input.employeeCount || '',
        empCountCorrect: findFieldStatus(validation.fieldValidations, 'Employee Count'),
        empUpdated: findFieldUpdated(validation.fieldValidations, 'Employee Count'),
        empPercentDifference: findFieldPercentDiff(validation.fieldValidations, 'Employee Count'),
        empYear: new Date().getFullYear().toString(),
        empSource: findFieldSource(validation.fieldValidations, 'Employee Count'),
        empComments: findFieldReasoning(validation.fieldValidations, 'Employee Count'),

        revenueUsd: record.input.revenueUsd || '',
        revCorrect: findFieldStatus(validation.fieldValidations, 'Revenue'),
        revUpdated: findFieldUpdated(validation.fieldValidations, 'Revenue'),
        revConverted: 'No',
        revPercentDifference: findFieldPercentDiff(validation.fieldValidations, 'Revenue'),
        revYear: new Date().getFullYear().toString(),
        revSource: findFieldSource(validation.fieldValidations, 'Revenue'),
        revComments: findFieldReasoning(validation.fieldValidations, 'Revenue'),

        street: record.input.street || '',
        streetCorrect: findFieldStatus(validation.fieldValidations, 'Street'),
        streetUpdated: findFieldUpdated(validation.fieldValidations, 'Street'),
        city: record.input.city || '',
        cityCorrect: findFieldStatus(validation.fieldValidations, 'City'),
        cityUpdated: findFieldUpdated(validation.fieldValidations, 'City'),
        state: record.input.state || '',
        stateCorrect: findFieldStatus(validation.fieldValidations, 'State'),
        stateUpdated: findFieldUpdated(validation.fieldValidations, 'State'),
        zip: record.input.zip || '',
        zipCorrect: findFieldStatus(validation.fieldValidations, 'ZIP'),
        zipUpdated: findFieldUpdated(validation.fieldValidations, 'ZIP'),
        country: record.input.country || '',
        countryCorrect: findFieldStatus(validation.fieldValidations, 'Country'),
        countryUpdated: findFieldUpdated(validation.fieldValidations, 'Country'),
        addressSource: findFieldSource(validation.fieldValidations, 'Address'),
        addressComments: findFieldReasoning(validation.fieldValidations, 'Address'),

        industry: record.input.industry || '',
        industryCorrect: findFieldStatus(validation.fieldValidations, 'Industry'),
        industryUpdated: findFieldUpdated(validation.fieldValidations, 'Industry'),
        industrySource: findFieldSource(validation.fieldValidations, 'Industry'),
        industryComments: findFieldReasoning(validation.fieldValidations, 'Industry'),

        parentCompanyDetails: record.input.parentCompanyDetails || '',
        parentCorrect: findFieldStatus(validation.fieldValidations, 'Parent Structure'),
        parentUpdated: findFieldUpdated(validation.fieldValidations, 'Parent Structure'),
        parentSource: findFieldSource(validation.fieldValidations, 'Parent Structure'),
        parentComments: findFieldReasoning(validation.fieldValidations, 'Parent Structure'),

        websiteUrl: record.input.websiteUrl || '',
        websiteCorrect: findFieldStatus(validation.fieldValidations, 'Website'),
        websiteUpdated: findFieldUpdated(validation.fieldValidations, 'Website'),
        websiteSource: findFieldSource(validation.fieldValidations, 'Website'),
        websiteComments: findFieldReasoning(validation.fieldValidations, 'Website'),

        phone: record.input.phone || '',
        phoneComments: '',

        notes: `${validation.overallNotes || ''} | Source audit: ${validation.sourceAuditNotes || 'N/A'} | Quality: ${qualityScore.overall}/100 (${qualityScore.color})`,
      };

      record.output = output;
      record.status = 'completed';
      record.fieldValidations = validation.fieldValidations || [];
      record.qualityScore = qualityScore;
      record.anomalies = anomalies;

      return output;
    },
  });

  for (const f of failed) {
    const record = processedRecords.find(r => r.id === f.recordId);
    if (record) {
      record.status = 'failed';
      record.error = f.lastError;
    }
  }

  return processedRecords;
}

function findField(validations: any[], fieldName: string): any | undefined {
  if (!validations) return undefined;
  return validations.find((v: any) => {
    const name = (v.field || '').toLowerCase();
    return name.includes(fieldName.toLowerCase());
  });
}

function findFieldStatus(validations: any[], fieldName: string): any {
  return findField(validations, fieldName)?.status || 'Not Found';
}

function findFieldUpdated(validations: any[], fieldName: string): string {
  const field = findField(validations, fieldName);
  return field?.updatedValue != null ? String(field.updatedValue) : '';
}

function findFieldSource(validations: any[], fieldName: string): string {
  const field = findField(validations, fieldName);
  return field?.source?.url || '';
}

function findFieldReasoning(validations: any[], fieldName: string): string {
  return findField(validations, fieldName)?.reasoning || '';
}

function findFieldPercentDiff(validations: any[], fieldName: string): string {
  const field = findField(validations, fieldName);
  return field?.percentDifference != null ? `${field.percentDifference}%` : '';
}
