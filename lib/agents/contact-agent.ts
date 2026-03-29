import type { ContactRecord, ContactOutput } from '@/lib/types/contact';
import type { SSEEvent } from '@/lib/types/common';
import { processBatches } from './batch-processor';
import { validateContactBatch } from '@/lib/ai/claude-validator';
import { matchPersonNames, matchJobTitles } from '@/lib/ai/entity-matcher';
import { detectContactAnomalies } from '@/lib/ai/anomaly-detector';
import { calculateRecordQualityScore } from '@/lib/ai/quality-scorer';
import { scrapeLinkedInProfile, validateLinkedInUrl, searchLinkedInProfile } from '@/lib/scraper/linkedin-scraper';
import { searchForLinkedInProfile, searchContactApprovedSources } from '@/lib/scraper/web-searcher';
import { COMMENT_TEMPLATES } from '@/lib/rules/contact-rules';

const BATCH_SIZE = parseInt(process.env.BATCH_SIZE || '10');
const MAX_RETRIES = parseInt(process.env.MAX_RETRIES || '3');
const RETRY_DELAY = parseInt(process.env.RETRY_DELAY_MS || '2000');

export async function runContactBenchmarking(
  records: ContactRecord[],
  onEvent: (event: SSEEvent) => void
): Promise<ContactRecord[]> {
  const processedRecords = [...records];

  const { results, failed } = await processBatches<ContactRecord>({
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

    onRecordStart: (record, index) => {
      onEvent({
        type: 'record_start',
        data: {
          recordId: record.id,
          recordName: `${record.input.firstName || ''} ${record.input.lastName || ''} @ ${record.input.companyName}`,
        },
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
      const input = record.input;
      let linkedinProfile = null;
      let linkedinValidation = null;
      let newLinkedinUrl = '';
      let linkedinComments = '';
      let connectionCount = '';

      // TIER 1: LinkedIn URL Validation & Scraping
      if (input.linkedinUrl) {
        onEvent({
          type: 'progress_update',
          data: { recordId: record.id, currentField: 'LinkedIn URL Validation' },
          timestamp: Date.now(),
        });

        // Validate URL (Two-Signal Rule)
        linkedinValidation = await validateLinkedInUrl(input.linkedinUrl);
        record.linkedinValidation = linkedinValidation;

        if (linkedinValidation.finalStatus === 'active') {
          // Scrape the profile
          onEvent({
            type: 'progress_update',
            data: { recordId: record.id, currentField: 'LinkedIn Profile Scraping' },
            timestamp: Date.now(),
          });

          linkedinProfile = await scrapeLinkedInProfile(input.linkedinUrl);
          if (linkedinProfile) {
            record.linkedinProfile = linkedinProfile;
            connectionCount = linkedinProfile.connectionCount;
            linkedinComments = COMMENT_TEMPLATES.linkedinVerified.replace('{connections}', connectionCount);
          }
        } else if (linkedinValidation.finalStatus === 'broken' || linkedinValidation.finalStatus === 'invalid') {
          // TIER 2: Search for replacement URL
          linkedinComments = 'Original LinkedIn URL broken (404); searching for new URL.';
        }
      }

      // TIER 2: Find missing/broken LinkedIn URLs
      if (!linkedinProfile && input.firstName && input.lastName) {
        onEvent({
          type: 'progress_update',
          data: { recordId: record.id, currentField: 'LinkedIn URL Search' },
          timestamp: Date.now(),
        });

        // Try web search first
        let foundUrl = await searchForLinkedInProfile(
          input.firstName,
          input.lastName,
          input.companyName
        );

        // Try LinkedIn in-app search if web search fails
        if (!foundUrl) {
          foundUrl = await searchLinkedInProfile(
            input.firstName,
            input.lastName,
            input.companyName
          );
        }

        if (foundUrl) {
          newLinkedinUrl = foundUrl;

          // Validate and scrape the new URL
          const newValidation = await validateLinkedInUrl(foundUrl);
          if (newValidation.finalStatus === 'active') {
            linkedinProfile = await scrapeLinkedInProfile(foundUrl);
            if (linkedinProfile) {
              record.linkedinProfile = linkedinProfile;
              connectionCount = linkedinProfile.connectionCount;

              if (input.linkedinUrl) {
                linkedinComments = COMMENT_TEMPLATES.linkedinBrokenNewFound;
              } else {
                linkedinComments = COMMENT_TEMPLATES.linkedinFound;
              }
            }
          }
        }
      }

      // TIER 3: Fallback to approved sources
      let approvedSourceResults: any[] = [];
      if (!linkedinProfile && input.firstName && input.lastName) {
        onEvent({
          type: 'progress_update',
          data: { recordId: record.id, currentField: 'Approved Source Search' },
          timestamp: Date.now(),
        });

        approvedSourceResults = await searchContactApprovedSources(
          input.firstName,
          input.lastName,
          input.companyName
        );
      }

      // Field Validation via Claude API
      onEvent({
        type: 'progress_update',
        data: { recordId: record.id, currentField: 'AI Validation' },
        timestamp: Date.now(),
      });

      const linkedinData = linkedinProfile ? {
        name: linkedinProfile.name,
        headline: linkedinProfile.headline,
        connectionCount: linkedinProfile.connectionCount,
        currentTitle: linkedinProfile.currentTitle,
        currentCompany: linkedinProfile.currentCompany,
        isActive: linkedinProfile.isActive,
      } : {};

      const validationResults = await validateContactBatch(
        [input],
        [linkedinData],
        [{ approvedSources: approvedSourceResults }]
      );

      const validation = validationResults[0];
      if (!validation) throw new Error('No validation result returned');

      // Anomaly Detection
      const anomalies = detectContactAnomalies(input, linkedinProfile ? {
        connectionCount: linkedinProfile.connectionCount,
        headline: linkedinProfile.headline,
      } : undefined);

      // Quality Scoring
      const qualityScore = calculateRecordQualityScore(
        validation.fieldValidations,
        anomalies
      );

      // Determine LinkedIn status
      let linkedinStatus: any = 'Not Found';
      if (linkedinProfile) {
        const connections = parseInt(connectionCount) || 0;
        // Default to US threshold (>20)
        linkedinStatus = connections > 20 ? 'Correct' : 'Incorrect';
      } else if (input.linkedinUrl && (linkedinValidation?.finalStatus === 'broken' || linkedinValidation?.finalStatus === 'invalid')) {
        linkedinStatus = newLinkedinUrl ? 'Incorrect' : 'Incorrect';
      } else if (!input.linkedinUrl && newLinkedinUrl) {
        linkedinStatus = 'Null';
      }

      if (!linkedinComments && !linkedinProfile) {
        linkedinComments = input.linkedinUrl
          ? COMMENT_TEMPLATES.linkedinBrokenNotFound
          : COMMENT_TEMPLATES.notFound;
      }

      // Build source URL
      const primarySourceUrl = linkedinProfile?.profileUrl || newLinkedinUrl ||
        (approvedSourceResults[0]?.url) || '';

      // Build output
      const output: ContactOutput = {
        sno: input.sno,
        companyName: input.companyName,

        linkedinUrl: input.linkedinUrl || '',
        connectionCount,
        linkedinStatus,
        linkedinSmarketersUpdated: newLinkedinUrl,
        linkedinComments,
        linkedinSourceUrl: linkedinProfile?.profileUrl || newLinkedinUrl || '',

        firstName: input.firstName || '',
        firstNameStatus: findFieldStatus(validation.fieldValidations, 'First Name'),
        firstNameSmarketersUpdated: findFieldUpdated(validation.fieldValidations, 'First Name'),

        lastName: input.lastName || '',
        lastNameStatus: findFieldStatus(validation.fieldValidations, 'Last Name'),
        lastNameSmarketersUpdated: findFieldUpdated(validation.fieldValidations, 'Last Name'),

        nameComments: linkedinProfile ? COMMENT_TEMPLATES.nameFromLinkedin :
          (approvedSourceResults.length > 0 ? COMMENT_TEMPLATES.nameFromWebsite : ''),
        nameSourceUrl: primarySourceUrl,

        jobTitle: input.jobTitle || '',
        jobTitleStatus: findFieldStatus(validation.fieldValidations, 'Job Title'),
        jobTitleDemandbaseQA: findFieldStatus(validation.fieldValidations, 'Job Title'),
        jobTitleSmarketersUpdated: findFieldUpdated(validation.fieldValidations, 'Job Title'),
        jobTitleComments: linkedinProfile ? COMMENT_TEMPLATES.titleFromLinkedin : findFieldReasoning(validation.fieldValidations, 'Job Title'),
        jobTitleSourceUrl: primarySourceUrl,

        currentEmployees: input.employmentStatus || '',
        currentEmployeesStatus: findFieldStatus(validation.fieldValidations, 'Employment'),
        employmentDemandbaseQA: findFieldStatus(validation.fieldValidations, 'Employment'),
        employmentSmarketersUpdated: findFieldUpdated(validation.fieldValidations, 'Employment'),
        employmentComments: linkedinProfile ? COMMENT_TEMPLATES.employmentFromLinkedin :
          (approvedSourceResults.length > 0 ? COMMENT_TEMPLATES.employmentFromWebsite : COMMENT_TEMPLATES.notFound),
        employmentSourceUrl: primarySourceUrl,

        comments: validation.overallNotes || '',
        notes: `Quality: ${qualityScore.overall}/100 (${qualityScore.color})${anomalies.length > 0 ? ' | Anomalies: ' + anomalies.map(a => a.description).join('; ') : ''}`,
      };

      // Update record
      record.output = output;
      record.status = 'completed';
      record.fieldValidations = validation.fieldValidations;
      record.qualityScore = qualityScore;
      record.anomalies = anomalies;

      return output;
    },
  });

  // Update failed records
  for (const f of failed) {
    const record = processedRecords.find(r => r.id === f.recordId);
    if (record) {
      record.status = 'failed';
      record.error = f.lastError;
    }
  }

  onEvent({
    type: 'all_complete',
    data: { progress: 100 },
    timestamp: Date.now(),
  });

  return processedRecords;
}

// Helper functions
function findField(validations: any[], fieldName: string): any | undefined {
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

function findFieldReasoning(validations: any[], fieldName: string): string {
  return findField(validations, fieldName)?.reasoning || '';
}
