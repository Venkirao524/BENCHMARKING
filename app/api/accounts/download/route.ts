import { NextResponse } from 'next/server';
import { generateAccountExcel } from '@/lib/excel/account-writer';

export async function GET() {
  try {
    const results = (globalThis as any).__accountResults;

    if (!results || results.length === 0) {
      return NextResponse.json({ error: 'No results available. Run benchmarking first.' }, { status: 400 });
    }

    const outputs = results
      .filter((r: any) => r.output)
      .map((r: any) => r.output);

    if (outputs.length === 0) {
      return NextResponse.json({ error: 'No completed results to export.' }, { status: 400 });
    }

    const buffer = await generateAccountExcel(outputs);

    return new Response(new Uint8Array(buffer), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="account-benchmarking-results-${new Date().toISOString().split('T')[0]}.xlsx"`,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
