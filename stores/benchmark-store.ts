import { create } from 'zustand';
import type { AgentType, BatchInfo, ProcessingSummary, RetryRecord, SSEEvent } from '@/lib/types/common';
import type { AccountRecord } from '@/lib/types/account';
import type { ContactRecord } from '@/lib/types/contact';

interface BenchmarkState {
  // Current agent state
  currentAgent: AgentType | null;
  isProcessing: boolean;
  isPaused: boolean;

  // Batch tracking
  batches: BatchInfo[];
  currentBatchIndex: number;

  // Records
  accountRecords: AccountRecord[];
  contactRecords: ContactRecord[];

  // Failed records for retry
  failedRecords: RetryRecord[];

  // Processing summary
  summary: ProcessingSummary | null;

  // SSE events log
  events: SSEEvent[];

  // LinkedIn browser status
  linkedinConnected: boolean;

  // Upload state
  uploadedFileName: string | null;
  totalRecords: number;

  // Actions
  setCurrentAgent: (agent: AgentType | null) => void;
  setProcessing: (processing: boolean) => void;
  setPaused: (paused: boolean) => void;

  setBatches: (batches: BatchInfo[]) => void;
  updateBatch: (index: number, batch: Partial<BatchInfo>) => void;
  setCurrentBatchIndex: (index: number) => void;

  setAccountRecords: (records: AccountRecord[]) => void;
  updateAccountRecord: (id: string, update: Partial<AccountRecord>) => void;

  setContactRecords: (records: ContactRecord[]) => void;
  updateContactRecord: (id: string, update: Partial<ContactRecord>) => void;

  addFailedRecord: (record: RetryRecord) => void;
  updateFailedRecord: (recordId: string, update: Partial<RetryRecord>) => void;
  clearFailedRecords: () => void;

  setSummary: (summary: ProcessingSummary | null) => void;

  addEvent: (event: SSEEvent) => void;
  clearEvents: () => void;

  setLinkedinConnected: (connected: boolean) => void;

  setUploadedFile: (fileName: string | null, totalRecords: number) => void;

  // Reset
  reset: () => void;
}

const initialState = {
  currentAgent: null as AgentType | null,
  isProcessing: false,
  isPaused: false,
  batches: [] as BatchInfo[],
  currentBatchIndex: 0,
  accountRecords: [] as AccountRecord[],
  contactRecords: [] as ContactRecord[],
  failedRecords: [] as RetryRecord[],
  summary: null as ProcessingSummary | null,
  events: [] as SSEEvent[],
  linkedinConnected: false,
  uploadedFileName: null as string | null,
  totalRecords: 0,
};

export const useBenchmarkStore = create<BenchmarkState>((set) => ({
  ...initialState,

  setCurrentAgent: (agent) => set({ currentAgent: agent }),
  setProcessing: (processing) => set({ isProcessing: processing }),
  setPaused: (paused) => set({ isPaused: paused }),

  setBatches: (batches) => set({ batches }),
  updateBatch: (index, batch) =>
    set((state) => ({
      batches: state.batches.map((b, i) => (i === index ? { ...b, ...batch } : b)),
    })),
  setCurrentBatchIndex: (index) => set({ currentBatchIndex: index }),

  setAccountRecords: (records) => set({ accountRecords: records }),
  updateAccountRecord: (id, update) =>
    set((state) => ({
      accountRecords: state.accountRecords.map((r) =>
        r.id === id ? { ...r, ...update } : r
      ),
    })),

  setContactRecords: (records) => set({ contactRecords: records }),
  updateContactRecord: (id, update) =>
    set((state) => ({
      contactRecords: state.contactRecords.map((r) =>
        r.id === id ? { ...r, ...update } : r
      ),
    })),

  addFailedRecord: (record) =>
    set((state) => ({ failedRecords: [...state.failedRecords, record] })),
  updateFailedRecord: (recordId, update) =>
    set((state) => ({
      failedRecords: state.failedRecords.map((r) =>
        r.recordId === recordId ? { ...r, ...update } : r
      ),
    })),
  clearFailedRecords: () => set({ failedRecords: [] }),

  setSummary: (summary) => set({ summary }),

  addEvent: (event) =>
    set((state) => ({ events: [...state.events.slice(-99), event] })),
  clearEvents: () => set({ events: [] }),

  setLinkedinConnected: (connected) => set({ linkedinConnected: connected }),

  setUploadedFile: (fileName, totalRecords) => set({ uploadedFileName: fileName, totalRecords }),

  reset: () => set(initialState),
}));
