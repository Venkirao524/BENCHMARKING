import { NextResponse } from 'next/server';
import { loginToLinkedIn } from '@/lib/scraper/linkedin-session';

export async function POST() {
  try {
    const result = await loginToLinkedIn();

    if (result.success) {
      return NextResponse.json({ success: true, message: result.message });
    } else {
      return NextResponse.json({ success: false, error: result.message }, { status: 400 });
    }
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
