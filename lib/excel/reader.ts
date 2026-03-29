import ExcelJS from 'exceljs';
import { z } from 'zod';
import type { AccountInput } from '@/lib/types/account';
import type { ContactInput } from '@/lib/types/contact';
import type { AccountRecord } from '@/lib/types/account';
import type { ContactRecord } from '@/lib/types/contact';

// Zod schemas for input validation
const accountInputSchema = z.object({
  sno: z.number().optional(),
  companyLegalName: z.string().min(1, 'Company name is required'),
  companyType: z.string().optional(),
  operatingStatus: z.string().optional(),
  employeeCount: z.number().optional(),
  revenueUsd: z.number().optional(),
  street: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zip: z.string().optional(),
  country: z.string().optional(),
  industry: z.string().optional(),
  parentCompanyDetails: z.string().optional(),
  websiteUrl: z.string().optional(),
  phone: z.string().optional(),
  tickerSymbol: z.string().optional(),
});

const contactInputSchema = z.object({
  sno: z.number().optional(),
  companyName: z.string().min(1, 'Company name is required'),
  linkedinUrl: z.string().optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  jobTitle: z.string().optional(),
  employmentStatus: z.string().optional(),
  email: z.string().optional(),
});

function generateId(): string {
  return `rec_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

function getCellValue(cell: ExcelJS.Cell): string | number | undefined {
  if (cell.value === null || cell.value === undefined) return undefined;
  if (typeof cell.value === 'object' && 'text' in cell.value) return cell.value.text;
  if (typeof cell.value === 'object' && 'result' in cell.value) return cell.value.result as any;
  if (typeof cell.value === 'object' && 'richText' in cell.value) {
    return (cell.value as any).richText.map((r: any) => r.text).join('');
  }
  return cell.value as string | number;
}

function normalizeHeader(header: string): string {
  return header
    .toLowerCase()
    .trim()
    .replace(/[\s_\-./()]+/g, '')
    .replace(/[^a-z0-9]/g, '');
}

// Comprehensive header mappings for account fields
const accountHeaderMap: Record<string, keyof AccountInput> = {
  // sno
  'sno': 'sno', 'serialno': 'sno', 'serialnumber': 'sno', 'no': 'sno', 'srno': 'sno', 'slno': 'sno',
  // Company Legal Name
  'companylegalname': 'companyLegalName', 'companyname': 'companyLegalName', 'legalname': 'companyLegalName',
  'company': 'companyLegalName', 'name': 'companyLegalName', 'accountname': 'companyLegalName',
  'account': 'companyLegalName', 'organization': 'companyLegalName', 'orgname': 'companyLegalName',
  // Company Type
  'companytype': 'companyType', 'cotype': 'companyType', 'type': 'companyType',
  'comptype': 'companyType', 'entitytype': 'companyType', 'businesstype': 'companyType',
  'organizationtype': 'companyType', 'orgtype': 'companyType',
  'ownershiptype': 'companyType', 'ownership': 'companyType', 'owntype': 'companyType',
  // Operating Status
  'operatingstatus': 'operatingStatus', 'costatus': 'operatingStatus', 'status': 'operatingStatus',
  'companystatus': 'operatingStatus', 'businessstatus': 'operatingStatus', 'opstatus': 'operatingStatus',
  'active': 'operatingStatus', 'activestatus': 'operatingStatus',
  // Employee Count
  'employees': 'employeeCount', 'employeecount': 'employeeCount', 'empcount': 'employeeCount',
  'numberofemployees': 'employeeCount', 'noofemployees': 'employeeCount', 'headcount': 'employeeCount',
  'totalemployees': 'employeeCount', 'numemployees': 'employeeCount', 'emp': 'employeeCount',
  'employeescount': 'employeeCount', 'workforce': 'employeeCount',
  'empsize': 'employeeCount', 'employeesize': 'employeeCount', 'companysize': 'employeeCount',
  'size': 'employeeCount', 'staffcount': 'employeeCount', 'staffsize': 'employeeCount',
  'noofemps': 'employeeCount', 'employeessize': 'employeeCount',
  'employeessinglesite': 'employeeCount', 'employeessite': 'employeeCount',
  'singlesite': 'employeeCount', 'siteemployees': 'employeeCount',
  // Revenue
  'revenueusd': 'revenueUsd', 'revenueusd000': 'revenueUsd', 'revenue': 'revenueUsd',
  'revenueusd000s': 'revenueUsd', 'annualrevenue': 'revenueUsd', 'totalrevenue': 'revenueUsd',
  'revenueinthousands': 'revenueUsd', 'rev': 'revenueUsd', 'revenuek': 'revenueUsd',
  'revenueusdthousands': 'revenueUsd', 'revenuerange': 'revenueUsd',
  'annualrevenuerange': 'revenueUsd', 'revenueinusd': 'revenueUsd',
  'estimatedrevenue': 'revenueUsd', 'companyrevenue': 'revenueUsd',
  'salesusd': 'revenueUsd', 'sales': 'revenueUsd', 'salesdollar': 'revenueUsd',
  'salesamount': 'revenueUsd', 'totalsales': 'revenueUsd', 'netsales': 'revenueUsd',
  'annualsales': 'revenueUsd', 'grossrevenue': 'revenueUsd',
  // Street
  'street': 'street', 'streetaddress': 'street', 'address': 'street',
  'address1': 'street', 'addressline1': 'street', 'hqaddress': 'street',
  'headquartersaddress': 'street', 'billingstreet': 'street', 'mailingstreet': 'street',
  // City
  'city': 'city', 'hqcity': 'city', 'billingcity': 'city', 'mailingcity': 'city',
  // State
  'state': 'state', 'province': 'state', 'stateprovince': 'state', 'region': 'state',
  'hqstate': 'state', 'billingstate': 'state', 'mailingstate': 'state',
  'stateregion': 'state', 'st': 'state', 'hqstateprovince': 'state',
  'stateorprovince': 'state', 'stateprov': 'state', 'provstate': 'state',
  // ZIP
  'zip': 'zip', 'zipcode': 'zip', 'postalcode': 'zip', 'postcode': 'zip',
  'hqzip': 'zip', 'billingzip': 'zip', 'mailingzip': 'zip', 'pincode': 'zip',
  // Country
  'country': 'country', 'countryname': 'country', 'nation': 'country',
  'hqcountry': 'country', 'billingcountry': 'country', 'mailingcountry': 'country',
  'countryregion': 'country', 'countryorregion': 'country', 'countrycode': 'country',
  'countryterritory': 'country', 'location': 'country',
  // Industry
  'industry': 'industry', 'industrytype': 'industry', 'industrysector': 'industry',
  'sector': 'industry', 'primaryindustry': 'industry', 'naics': 'industry',
  'sic': 'industry', 'industrycode': 'industry', 'vertical': 'industry',
  // Parent Company
  'parentcompanydetails': 'parentCompanyDetails', 'parentcompany': 'parentCompanyDetails',
  'familytree': 'parentCompanyDetails', 'parentstructure': 'parentCompanyDetails',
  'parentcompanydetailsfamilytree': 'parentCompanyDetails', 'parent': 'parentCompanyDetails',
  'parentname': 'parentCompanyDetails', 'ultimateparent': 'parentCompanyDetails',
  'globalparent': 'parentCompanyDetails', 'holdingcompany': 'parentCompanyDetails',
  'parenttype': 'parentCompanyDetails', 'parentcompanytype': 'parentCompanyDetails',
  // Website
  'websiteurl': 'websiteUrl', 'website': 'websiteUrl', 'url': 'websiteUrl',
  'companywebsite': 'websiteUrl', 'web': 'websiteUrl', 'homepage': 'websiteUrl',
  'domain': 'websiteUrl', 'companyurl': 'websiteUrl', 'siteurl': 'websiteUrl',
  // Phone
  'phone': 'phone', 'phonenumber': 'phone', 'telephone': 'phone',
  'tel': 'phone', 'companyphonenumber': 'phone', 'hqphone': 'phone',
  'mainphone': 'phone', 'primaryphone': 'phone',
  // Ticker
  'tickersymbol': 'tickerSymbol', 'ticker': 'tickerSymbol', 'stocksymbol': 'tickerSymbol',
  'symbol': 'tickerSymbol', 'stockticker': 'tickerSymbol',
};

const contactHeaderMap: Record<string, keyof ContactInput> = {
  // sno
  'sno': 'sno', 'serialno': 'sno', 'no': 'sno', 'srno': 'sno', 'slno': 'sno',
  // Company Name
  'companyname': 'companyName', 'company': 'companyName', 'accountname': 'companyName',
  'organization': 'companyName', 'account': 'companyName', 'employer': 'companyName',
  // LinkedIn URL
  'linkedinurl': 'linkedinUrl', 'linkedin': 'linkedinUrl', 'linkedinprofile': 'linkedinUrl',
  'profileurl': 'linkedinUrl', 'linkedinprofileurl': 'linkedinUrl', 'liurl': 'linkedinUrl',
  'linkedinlink': 'linkedinUrl', 'profilelink': 'linkedinUrl',
  // First Name
  'firstname': 'firstName', 'first': 'firstName', 'fname': 'firstName',
  'givenname': 'firstName', 'firstn': 'firstName',
  // Last Name
  'lastname': 'lastName', 'last': 'lastName', 'lname': 'lastName',
  'surname': 'lastName', 'familyname': 'lastName', 'lastn': 'lastName',
  // Job Title
  'jobtitle': 'jobTitle', 'title': 'jobTitle', 'designation': 'jobTitle',
  'position': 'jobTitle', 'role': 'jobTitle', 'currenttitle': 'jobTitle',
  'currentjobtitle': 'jobTitle',
  // Employment Status
  'employmentstatus': 'employmentStatus', 'currentemployees': 'employmentStatus',
  'employment': 'employmentStatus', 'current': 'employmentStatus',
  'iscurrent': 'employmentStatus', 'status': 'employmentStatus',
  'empstatus': 'employmentStatus',
  // Email
  'email': 'email', 'emailaddress': 'email', 'emailid': 'email',
  'workemail': 'email', 'businessemail': 'email', 'companyemail': 'email',
};

/**
 * Read all raw headers from the first row of the worksheet.
 * Returns both mapped headers and original header names.
 */
function readHeaders(
  worksheet: ExcelJS.Worksheet,
  headerMap: Record<string, string>
): {
  mapped: Map<number, string>;
  rawHeaders: Map<number, string>;
  unmappedHeaders: string[];
} {
  const mapped = new Map<number, string>();
  const rawHeaders = new Map<number, string>();
  const unmappedHeaders: string[] = [];

  const headerRow = worksheet.getRow(1);
  headerRow.eachCell((cell, colNumber) => {
    const raw = String(getCellValue(cell) || '').trim();
    if (!raw) return;

    rawHeaders.set(colNumber, raw);
    const normalized = normalizeHeader(raw);
    const field = headerMap[normalized];

    if (field) {
      // Avoid duplicate mappings (first match wins)
      const alreadyMapped = [...mapped.values()].includes(field);
      if (!alreadyMapped) {
        mapped.set(colNumber, field);
      }
    } else {
      unmappedHeaders.push(raw);
    }
  });

  return { mapped, rawHeaders, unmappedHeaders };
}

export async function parseAccountsExcel(buffer: Buffer): Promise<{
  records: AccountRecord[];
  totalRecords: number;
  errors: string[];
  rawHeaders: string[];
  unmappedHeaders: string[];
}> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as any);

  const worksheet = workbook.worksheets[0];
  if (!worksheet) throw new Error('No worksheet found in the uploaded file');

  const records: AccountRecord[] = [];
  const errors: string[] = [];

  const { mapped: headers, rawHeaders, unmappedHeaders } = readHeaders(worksheet, accountHeaderMap);

  if (headers.size === 0) {
    throw new Error(
      `Could not identify any valid columns. Found headers: ${[...rawHeaders.values()].join(', ')}. ` +
      `Expected headers like: Company Legal Name, Co. Type, Co. Status, Employees, Revenue, etc.`
    );
  }

  // Log mapping info
  if (unmappedHeaders.length > 0) {
    errors.push(`Note: ${unmappedHeaders.length} column(s) not recognized and skipped: ${unmappedHeaders.join(', ')}`);
  }

  // Read data rows
  for (let rowNum = 2; rowNum <= worksheet.rowCount; rowNum++) {
    const row = worksheet.getRow(rowNum);
    const rowData: Record<string, any> = {};

    let hasData = false;
    headers.forEach((field, colNumber) => {
      const value = getCellValue(row.getCell(colNumber));
      if (value !== undefined && value !== '') {
        hasData = true;
        rowData[field] = value;
      }
    });

    if (!hasData) continue;

    // Auto-assign sno if missing
    if (!rowData.sno) rowData.sno = rowNum - 1;

    // Parse numeric fields - handle various formats
    if (rowData.employeeCount) {
      const cleaned = String(rowData.employeeCount).replace(/[,$\s]/g, '');
      rowData.employeeCount = Number(cleaned) || undefined;
    }
    if (rowData.revenueUsd) {
      const cleaned = String(rowData.revenueUsd).replace(/[,$\s]/g, '');
      rowData.revenueUsd = Number(cleaned) || undefined;
    }
    // Ensure zip is treated as string
    if (rowData.zip !== undefined) {
      rowData.zip = String(rowData.zip);
    }

    const result = accountInputSchema.safeParse(rowData);
    if (result.success) {
      records.push({
        id: generateId(),
        input: result.data as AccountInput,
        status: 'pending',
        fieldValidations: [],
        anomalies: [],
      });
    } else {
      errors.push(`Row ${rowNum}: ${result.error.issues.map(i => i.message).join(', ')}`);
    }
  }

  return {
    records,
    totalRecords: records.length,
    errors,
    rawHeaders: [...rawHeaders.values()],
    unmappedHeaders,
  };
}

export async function parseContactsExcel(buffer: Buffer): Promise<{
  records: ContactRecord[];
  totalRecords: number;
  errors: string[];
  rawHeaders: string[];
  unmappedHeaders: string[];
}> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as any);

  const worksheet = workbook.worksheets[0];
  if (!worksheet) throw new Error('No worksheet found in the uploaded file');

  const records: ContactRecord[] = [];
  const errors: string[] = [];

  const { mapped: headers, rawHeaders, unmappedHeaders } = readHeaders(worksheet, contactHeaderMap);

  if (headers.size === 0) {
    throw new Error(
      `Could not identify any valid columns. Found headers: ${[...rawHeaders.values()].join(', ')}. ` +
      `Expected headers like: Company Name, LinkedIn URL, First Name, Last Name, Job Title, etc.`
    );
  }

  if (unmappedHeaders.length > 0) {
    errors.push(`Note: ${unmappedHeaders.length} column(s) not recognized and skipped: ${unmappedHeaders.join(', ')}`);
  }

  // Read data rows
  for (let rowNum = 2; rowNum <= worksheet.rowCount; rowNum++) {
    const row = worksheet.getRow(rowNum);
    const rowData: Record<string, any> = {};

    let hasData = false;
    headers.forEach((field, colNumber) => {
      const value = getCellValue(row.getCell(colNumber));
      if (value !== undefined && value !== '') {
        hasData = true;
        rowData[field] = value;
      }
    });

    if (!hasData) continue;

    if (!rowData.sno) rowData.sno = rowNum - 1;

    const result = contactInputSchema.safeParse(rowData);
    if (result.success) {
      records.push({
        id: generateId(),
        input: result.data as ContactInput,
        status: 'pending',
        fieldValidations: [],
        anomalies: [],
      });
    } else {
      errors.push(`Row ${rowNum}: ${result.error.issues.map(i => i.message).join(', ')}`);
    }
  }

  return {
    records,
    totalRecords: records.length,
    errors,
    rawHeaders: [...rawHeaders.values()],
    unmappedHeaders,
  };
}
