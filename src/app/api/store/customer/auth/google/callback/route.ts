import { NextRequest, NextResponse } from "next/server";
import { isSameOriginCustomerRequest, setCustomerSessionCookies } from "@/lib/customer-auth";
import { customerOAuthClient } from "@/lib/customer-oauth";

export async function GET(request: NextRequest) {
  if (!isSameOriginCustomerRequest(request)) return NextResponse.json({ error: "The request is not allowed." }, { status: 403 });
  const code = request.nextUrl.searchParams.get("code");
  if (!code) return NextResponse.json({ error: "Google sign in code is missing." }, { status: 400 });
  try {
    const client = await customerOAuthClient();
    const { data, error } = await client.auth.exchangeCodeForSession(code);
    if (error || !data.session) return NextResponse.json({ error: "Could not complete Google sign in." }, { status: 401 });
    const response = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "private, no-store" } });
    setCustomerSessionCookies(response, data.session, request);
    return response;
  } catch {
    return NextResponse.json({ error: "Could not complete Google sign in right now." }, { status: 503 });
  }
}
