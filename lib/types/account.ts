import { ValidationStatus, FieldValidation, RecordQualityScore, RecordStatus, AnomalyFlag } from './common';

// Input account record (parsed from uploaded XLSX)
export interface AccountInput {
  sno: number;
  companyLegalName: string;
  companyType?: string; // Private / Public / Organization / Government
  operatingStatus?: string;
  employeeCount?: number;
  revenueUsd?: number; // in thousands
  street?: string;
  city?: string;
  state?: string;
  zip?: string;
  country?: string;
  industry?: string;
  parentCompanyDetails?: string;
  websiteUrl?: string;
  phone?: string;
  tickerSymbol?: string;
}

// Account acquisition info
export type AcquiredType = 'Merged' | 'Acquired' | 'Rebranded' | 'Dissolved' | 'Amalgamated' | 'Active';

// Validated account record (full 71-column output)
export interface AccountOutput {
  sno: number;

  // Company Legal Name (cols 2-6)
  companyLegalName: string;
  nameCorrect: ValidationStatus;
  nameUpdated: string;
  nameSource: string;
  nameComments: string;

  // Acquisition (cols 7-9)
  isCompanyAcquired: 'Yes' | 'No';
  acquiredType: AcquiredType | '';
  acquiredSourceUrl: string;

  // Company Type (cols 10-14)
  companyType: string;
  companyTypeCorrect: ValidationStatus;
  companyTypeUpdated: string;
  companyTypeSource: string;
  companyTypeComments: string;

  // Ticker (cols 15-16)
  tickerSymbol: string;
  tickerSourceUrl: string;

  // Operating Status (cols 17-21)
  operatingStatus: string;
  statusCorrect: ValidationStatus;
  statusUpdated: string;
  statusSource: string;
  statusComments: string;

  // Employees (cols 22-28)
  employees: number | string;
  empCountCorrect: ValidationStatus;
  empUpdated: number | string;
  empPercentDifference: string;
  empYear: string;
  empSource: string;
  empComments: string;

  // Revenue (cols 29-36)
  revenueUsd: number | string;
  revCorrect: ValidationStatus;
  revUpdated: number | string;
  revConverted: string;
  revPercentDifference: string;
  revYear: string;
  revSource: string;
  revComments: string;

  // Address (cols 37-53)
  street: string;
  streetCorrect: ValidationStatus;
  streetUpdated: string;
  city: string;
  cityCorrect: ValidationStatus;
  cityUpdated: string;
  state: string;
  stateCorrect: ValidationStatus;
  stateUpdated: string;
  zip: string;
  zipCorrect: ValidationStatus;
  zipUpdated: string;
  country: string;
  countryCorrect: ValidationStatus;
  countryUpdated: string;
  addressSource: string;
  addressComments: string;

  // Industry (cols 54-58)
  industry: string;
  industryCorrect: ValidationStatus;
  industryUpdated: string;
  industrySource: string;
  industryComments: string;

  // Parent (cols 59-63)
  parentCompanyDetails: string;
  parentCorrect: ValidationStatus;
  parentUpdated: string;
  parentSource: string;
  parentComments: string;

  // Website (cols 64-68)
  websiteUrl: string;
  websiteCorrect: ValidationStatus;
  websiteUpdated: string;
  websiteSource: string;
  websiteComments: string;

  // Phone (cols 69-70)
  phone: string;
  phoneComments: string;

  // Notes (col 71)
  notes: string;
}

// Account processing record (internal)
export interface AccountRecord {
  id: string;
  input: AccountInput;
  output?: AccountOutput;
  status: RecordStatus;
  fieldValidations: FieldValidation[];
  qualityScore?: RecordQualityScore;
  anomalies: AnomalyFlag[];
  error?: string;
}
