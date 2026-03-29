import { NextRequest } from 'next/server';
import { runContactBenchmarking } from '@/lib/agents/contact-agent';
import type { SSEEvent } from '@/lib/types/common';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function GET(request: NextRequest) {
  const records = (globalThis as any).__contactRecords;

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

      sendEvent({
        type: 'progress_update',
        data: { progress: 0 },
        timestamp: Date.now(),
      });

      console.log(`[Benchmark API] Starting contact benchmarking for ${records.length} records...`);

      try {
        const results = await runContactBenchmarking(records, sendEvent);
        (globalThis as any).__contactResults = results;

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
