import ExcelJS from 'exceljs';
import type { ContactOutput } from '@/lib/types/contact';

const CONTACT_HEADERS = [
  's-no',
  'Company Name',
  'Linkedin URL',
  'No. of Connection',
  'LinkedIn Status',
  'Smarketers Updated',
  'Comments',
  'Source URL',
  'FirstName',
  'First Name Status',
  'Smarketers Updated',
  'LastName',
  'Last Name Status',
  'Smarketers Updated',
  'Comments',
  'Source URL',
  'Job Title',
  'Job Title Status',
  'Demandbase QA',
  'Smarketers Updated',
  'Comments',
  'Source URL',
  'Current Employees',
  'Current Employees',
  'Demandbase QA',
  'Smarketers Updated',
  'Comments',
  'Source URL',
  'Comments',
  'Notes',
];

function contactToRow(record: ContactOutput): (string | number)[] {
  return [
    record.sno,
    record.companyName,
    record.linkedinUrl,
    record.connectionCount,
    record.linkedinStatus,
    record.linkedinSmarketersUpdated,
    record.linkedinComments,
    record.linkedinSourceUrl,
    record.firstName,
    record.firstNameStatus,
    record.firstNameSmarketersUpdated,
    record.lastName,
    record.lastNameStatus,
    record.lastNameSmarketersUpdated,
    record.nameComments,
    record.nameSourceUrl,
    record.jobTitle,
    record.jobTitleStatus,
    record.jobTitleDemandbaseQA,
    record.jobTitleSmarketersUpdated,
    record.jobTitleComments,
    record.jobTitleSourceUrl,
    record.currentEmployees,
    record.currentEmployeesStatus,
    record.employmentDemandbaseQA,
    record.employmentSmarketersUpdated,
    record.employmentComments,
    record.employmentSourceUrl,
    record.comments,
    record.notes,
  ];
}

export async function generateContactExcel(records: ContactOutput[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Demandbase Benchmarking Platform';
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet('Contacts', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  // Add headers
  const headerRow = worksheet.addRow(CONTACT_HEADERS);
  headerRow.font = { bold: true, size: 11, name: 'Calibri' };
  headerRow.alignment = { vertical: 'middle', wrapText: true };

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
    const row = worksheet.addRow(contactToRow(record));
    row.font = { size: 11, name: 'Calibri' };

    row.eachCell((cell) => {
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

  // Auto-fit columns
  worksheet.columns.forEach((column) => {
    let maxLength = 0;
    column.eachCell?.({ includeEmpty: true }, (cell) => {
      const length = String(cell.value || '').length;
      if (length > maxLength) maxLength = length;
    });
    column.width = Math.min(Math.max(maxLength + 2, 10), 35);
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
