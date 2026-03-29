// Validation status - exactly these 4 values
export type ValidationStatus = 'Correct' | 'Incorrect' | 'Null' | 'Not Found';

// Quality score color
export type QualityColor = 'green' | 'yellow' | 'red';

// Batch processing status
export type BatchStatus = 'pending' | 'processing' | 'completed' | 'failed';

// Agent type
export type AgentType = 'accounts' | 'contacts';

// Record processing status
export type RecordStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'retrying';

// Quality score for a single field
export interface FieldQualityScore {
  score: number; // 0-100
  color: QualityColor;
  factors: {
    sourceCount: number;
    sourceRecency: number;
    consistency: number;
    anomalyFlags: number;
  };
}

// Quality score for a full record
export interface RecordQualityScore {
  overall: number;
  color: QualityColor;
  fields: Record<string, FieldQualityScore>;
}

// Batch info
export interface BatchInfo {
  batchIndex: number;
  totalBatches: number;
  batchSize: number;
  status: BatchStatus;
  startTime?: number;
  endTime?: number;
  recordIds: string[];
}

// Retry record
export interface RetryRecord {
  recordId: string;
  attempts: number;
  maxAttempts: number;
  lastError: string;
  nextRetryAt?: number;
  status: 'queued' | 'retrying' | 'exhausted' | 'resolved';
}

// SSE event types
export type SSEEventType =
  | 'batch_start'
  | 'batch_complete'
  | 'record_start'
  | 'record_complete'
  | 'record_failed'
  | 'progress_update'
  | 'retry_start'
  | 'retry_complete'
  | 'all_complete'
  | 'error';

export interface SSEEvent {
  type: SSEEventType;
  data: {
    batchIndex?: number;
    totalBatches?: number;
    recordId?: string;
    recordName?: string;
    currentField?: string;
    status?: ValidationStatus;
    progress?: number; // 0-100
    error?: string;
    result?: unknown;
  };
  timestamp: number;
}

// Source classification
export type SourceType = 'approved' | 'prohibited' | 'neutral';

export interface SourceInfo {
  url: string;
  name: string;
  type: SourceType;
  isLive?: boolean;
  textFragment?: string;
}

// Anomaly flag
export interface AnomalyFlag {
  field: string;
  type: 'outlier' | 'spike' | 'inconsistency' | 'suspicious';
  severity: 'low' | 'medium' | 'high';
  description: string;
  zScore?: number;
}

// Claude validation response for a single field
export interface FieldValidation {
  field: string;
  status: ValidationStatus;
  inputValue: string | number | null;
  actualValue: string | number | null;
  updatedValue?: string | number | null;
  percentDifference?: number;
  source?: SourceInfo;
  reasoning: string;
  ruleApplied: string;
  confidence: number;
}

// Processing progress summary
export interface ProcessingSummary {
  totalRecords: number;
  completedRecords: number;
  failedRecords: number;
  retryingRecords: number;
  currentBatch: number;
  totalBatches: number;
  startTime: number;
  estimatedEndTime?: number;
  qualityDistribution: {
    green: number;
    yellow: number;
    red: number;
  };
}
