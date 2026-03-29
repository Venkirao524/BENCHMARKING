import { NextRequest, NextResponse } from 'next/server';
import { parseAccountsExcel } from '@/lib/excel/reader';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
      return NextResponse.json({ error: 'File must be an Excel file (.xlsx or .xls)' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const { records, totalRecords, errors, rawHeaders, unmappedHeaders } = await parseAccountsExcel(buffer);

    if (records.length === 0) {
      return NextResponse.json({
        error: 'No valid records found in the file',
        parseErrors: errors,
        rawHeaders,
        unmappedHeaders,
      }, { status: 400 });
    }

    // Store records in global state for benchmark endpoint
    (globalThis as any).__accountRecords = records;
    (globalThis as any).__accountBuffer = buffer;

    return NextResponse.json({
      success: true,
      totalRecords,
      records: records.map(r => ({
        id: r.id,
        input: r.input,
        status: r.status,
      })),
      parseErrors: errors,
      rawHeaders,
      unmappedHeaders,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
