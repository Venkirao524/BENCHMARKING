import { NextResponse } from 'next/server';
import { getSessionStatus, isLinkedInLoggedIn } from '@/lib/scraper/linkedin-session';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const status = getSessionStatus();

    let loggedIn = false;
    if (status.connected) {
      loggedIn = await isLinkedInLoggedIn();
    }

    return NextResponse.json({
      connected: status.connected && loggedIn,
      browserConnected: status.connected,
      hasCookies: status.hasCookies,
      loggedIn,
    });
  } catch (error: any) {
    return NextResponse.json({
      connected: false,
      browserConnected: false,
      hasCookies: false,
      loggedIn: false,
      error: error.message,
    });
  }
}
