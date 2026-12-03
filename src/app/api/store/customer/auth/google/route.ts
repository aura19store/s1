import { NextRequest, NextResponse } from 'next/server';
import { customerOAuthClient } from '@/lib/customer-oauth';

export async function GET(request: NextRequest) {
  try {
    const client = await customerOAuthClient();
    const redirectTo = new URL('/account/google-callback', request.nextUrl.origin).toString();
    const { data, error } = await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
    if (error || !data.url) {
      return NextResponse.json({ error: 'Could not start Google sign in.' }, { status: 503 });
    }
    return NextResponse.redirect(data.url);
  } catch {
    return NextResponse.json({ error: 'Could not start Google sign in right now.' }, { status: 503 });
  }
}
