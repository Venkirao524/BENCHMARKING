import { NextRequest } from 'next/server';
import { runAccountBenchmarking } from '@/lib/agents/account-agent';
import type { SSEEvent } from '@/lib/types/common';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function GET(request: NextRequest) {
  const records = (globalThis as any).__accountRecords;

  if (!records || records.length === 0) {
    return new Response(
      JSON.stringify({ error: 'No records to process. Upload a file first.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (event: SSEEvent) => {
        try {
          const data = `data: ${JSON.stringify(event)}\n\n`;
          controller.enqueue(encoder.encode(data));
        } catch (e) {
          console.error('[SSE] Failed to send event:', e);
        }
      };

      // Send immediate "started" event so client knows connection works
      sendEvent({
        type: 'progress_update',
        data: { progress: 0 },
        timestamp: Date.now(),
      });

      console.log(`[Benchmark API] Starting account benchmarking for ${records.length} records...`);

      try {
        const results = await runAccountBenchmarking(records, sendEvent);
        (globalThis as any).__accountResults = results;

        console.log(`[Benchmark API] Completed. ${results.filter((r: any) => r.status === 'completed').length}/${results.length} succeeded.`);

        sendEvent({
          type: 'all_complete',
          data: { progress: 100 },
          timestamp: Date.now(),
        });
      } catch (error: any) {
        console.error('[Benchmark API] Error:', error.message);
        sendEvent({
          type: 'error',
          data: { error: error.message },
          timestamp: Date.now(),
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
