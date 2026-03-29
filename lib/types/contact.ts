import { ValidationStatus, FieldValidation, RecordQualityScore, RecordStatus, AnomalyFlag } from './common';

// LinkedIn URL validation status
export type LinkedInURLStatus = 'active' | 'broken' | 'redirected' | 'needs_manual_check' | 'invalid' | 'not_checked';

// Input contact record (parsed from uploaded XLSX)
export interface ContactInput {
  sno: number;
  companyName: string;
  linkedinUrl?: string;
  firstName?: string;
  lastName?: string;
  jobTitle?: string;
  employmentStatus?: string; // "Current" etc.
  email?: string;
}

// Validated contact record (full 30-column output)
export interface ContactOutput {
  // Basic (cols 1-2)
  sno: number;
  companyName: string;

  // LinkedIn (cols 3-8)
  linkedinUrl: string;
  connectionCount: string; // "500+", "143", etc.
  linkedinStatus: ValidationStatus;
  linkedinSmarketersUpdated: string; // New/updated LinkedIn URL
  linkedinComments: string;
  linkedinSourceUrl: string;

  // First Name (cols 9-11)
  firstName: string;
  firstNameStatus: ValidationStatus;
  firstNameSmarketersUpdated: string;

  // Last Name (cols 12-14)
  lastName: string;
  lastNameStatus: ValidationStatus;
  lastNameSmarketersUpdated: string;

  // Name Comments (cols 15-16)
  nameComments: string;
  nameSourceUrl: string;

  // Job Title (cols 17-22)
  jobTitle: string;
  jobTitleStatus: ValidationStatus;
  jobTitleDemandbaseQA: string;
  jobTitleSmarketersUpdated: string;
  jobTitleComments: string;
  jobTitleSourceUrl: string;

  // Employment (cols 23-28)
  currentEmployees: string;
  currentEmployeesStatus: ValidationStatus;
  employmentDemandbaseQA: string;
  employmentSmarketersUpdated: string;
  employmentComments: string;
  employmentSourceUrl: string;

  // General (cols 29-30)
  comments: string;
  notes: string;
}

// LinkedIn profile data (scraped from Playwright)
export interface LinkedInProfileData {
  name: string;
  firstName: string;
  lastName: string;
  headline: string;
  connectionCount: string;
  currentTitle: string;
  currentCompany: string;
  employmentStartDate?: string;
  location: string;
  isActive: boolean;
  profileUrl: string;
  rawText: string;
}

// LinkedIn URL validation result
export interface LinkedInURLValidation {
  originalUrl: string;
  slug: string;
  webSearchStatus: 'found' | 'not_found' | 'inconclusive';
  browserStatus: 'loaded' | '404' | 'authwall' | 'captcha' | 'error';
  finalStatus: LinkedInURLStatus;
  newUrl?: string;
  checkedOn: string;
}

// Contact processing record (internal)
export interface ContactRecord {
  id: string;
  input: ContactInput;
  output?: ContactOutput;
  status: RecordStatus;
  linkedinValidation?: LinkedInURLValidation;
  linkedinProfile?: LinkedInProfileData;
  fieldValidations: FieldValidation[];
  qualityScore?: RecordQualityScore;
  anomalies: AnomalyFlag[];
  error?: string;
}
