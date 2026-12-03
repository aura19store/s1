import { NextRequest, NextResponse } from 'next/server';
import { isSameOriginCustomerRequest } from '@/lib/customer-auth';
import { customerOAuthClient } from '@/lib/customer-oauth';

export async function GET(request: NextRequest) {
  if (!isSameOriginCustomerRequest(request)) {
    return NextResponse.json({ error: 'The request is not allowed.' }, { status: 403 });
  }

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
