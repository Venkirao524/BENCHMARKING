import ExcelJS from 'exceljs';
import type { AccountOutput } from '@/lib/types/account';

const ACCOUNT_HEADERS = [
  'sno',
  'Company Legal Name', 'Name Correct?', 'Updated', 'Source', 'Comments',
  'is company acquired', 'ACQUIRED TYPE', 'Source Url',
  'Co. Type', 'Co. type correct?', 'Updated', 'Source', 'Comments',
  'Ticker Symbol', 'Source Url',
  'Co. Status', 'Status correct?', 'Updated', 'Source', 'Comments',
  'Employees', 'Emp count correct?', 'Updated', '% Difference', 'Year', 'Source', 'Comments',
  'revenue_usd (000)', 'Rev Correct?', 'Updated', 'Converted', '% Difference', 'Year', 'source', 'Comments',
  'street', 'street correct?', 'Updated',
  'city', 'city correct?', 'Updated',
  'state', 'state correct?', 'Updated',
  'zip', 'zip correct?', 'Updated',
  'country', 'country correct?', 'Updated',
  'Source', 'Comments',
  'industry', 'Industry correct?', 'Updated', 'Source', 'Comments',
  'Parent company details/Family Tree', 'Parent correct?', 'Updated', 'Source', 'Comments',
  'Website url', 'website correct?', 'Updated', 'Source', 'Comments',
  'Phone', 'Comments',
  'NOTES',
];

function accountToRow(record: AccountOutput): (string | number)[] {
  return [
    record.sno,
    record.companyLegalName, record.nameCorrect, record.nameUpdated, record.nameSource, record.nameComments,
    record.isCompanyAcquired, record.acquiredType, record.acquiredSourceUrl,
    record.companyType, record.companyTypeCorrect, record.companyTypeUpdated, record.companyTypeSource, record.companyTypeComments,
    record.tickerSymbol, record.tickerSourceUrl,
    record.operatingStatus, record.statusCorrect, record.statusUpdated, record.statusSource, record.statusComments,
    record.employees, record.empCountCorrect, record.empUpdated, record.empPercentDifference, record.empYear, record.empSource, record.empComments,
    record.revenueUsd, record.revCorrect, record.revUpdated, record.revConverted, record.revPercentDifference, record.revYear, record.revSource, record.revComments,
    record.street, record.streetCorrect, record.streetUpdated,
    record.city, record.cityCorrect, record.cityUpdated,
    record.state, record.stateCorrect, record.stateUpdated,
    record.zip, record.zipCorrect, record.zipUpdated,
    record.country, record.countryCorrect, record.countryUpdated,
    record.addressSource, record.addressComments,
    record.industry, record.industryCorrect, record.industryUpdated, record.industrySource, record.industryComments,
    record.parentCompanyDetails, record.parentCorrect, record.parentUpdated, record.parentSource, record.parentComments,
    record.websiteUrl, record.websiteCorrect, record.websiteUpdated, record.websiteSource, record.websiteComments,
    record.phone, record.phoneComments,
    record.notes,
  ];
}

export async function generateAccountExcel(records: AccountOutput[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Demandbase Benchmarking Platform';
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet('Accounts', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  // Add headers
  const headerRow = worksheet.addRow(ACCOUNT_HEADERS);
  headerRow.font = { bold: true, size: 11, name: 'Calibri' };
  headerRow.alignment = { vertical: 'middle', wrapText: true };

  // Style header with background color
  headerRow.eachCell((cell) => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' },
    };
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11, name: 'Calibri' };
    cell.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' },
    };
  });

  // Add data rows
  for (const record of records) {
    const row = worksheet.addRow(accountToRow(record));
    row.font = { size: 11, name: 'Calibri' };

    // Color-code status cells
    row.eachCell((cell, colNumber) => {
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' },
      };

      const value = String(cell.value || '');
      if (value === 'Correct') {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFC6EFCE' } };
        cell.font = { size: 11, name: 'Calibri', color: { argb: 'FF006100' } };
      } else if (value === 'Incorrect') {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFC7CE' } };
        cell.font = { size: 11, name: 'Calibri', color: { argb: 'FF9C0006' } };
      } else if (value === 'Not Found') {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFEB9C' } };
        cell.font = { size: 11, name: 'Calibri', color: { argb: 'FF9C6500' } };
      } else if (value === 'Null') {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9D9D9' } };
      }
    });
  }

  // Auto-fit column widths
  worksheet.columns.forEach((column) => {
    let maxLength = 0;
    column.eachCell?.({ includeEmpty: true }, (cell) => {
      const length = String(cell.value || '').length;
      if (length > maxLength) maxLength = length;
    });
    column.width = Math.min(Math.max(maxLength + 2, 10), 40);
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
