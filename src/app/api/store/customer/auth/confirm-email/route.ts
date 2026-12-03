import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import {
  customerAuthClient,
  isSameOriginCustomerRequest,
  setCustomerSessionCookies,
} from "@/lib/customer-auth";

const payload = z.object({accessToken: z.string().min(1).max(8192), refreshToken: z.string().min(1).max(8192) });

export async function POST(request: NextRequest) {
  if (!isSameOriginCustomerRequest(request)) {
    return NextResponse.json({error: "The request is not allowed."}, {status: 403});
  }

  try {
    const parsed = payload.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({error: "Invalid email confirmation link."}, {status: 400});
    }

    const client = customerAuthClient();
    const { data, error } = await client.auth.setSession({access_token: parsed.data.accessToken, refresh_token: parsed.data.refreshToken });

    if (error || !data.session) {
      return NextResponse.json({error: "Email confirmation link expired or is no longer valid."}, {status: 401});
    }

    const response = NextResponse.json({message: "Email confirmed and signed in."}, {headers: {"Cache-Control": "private, no-store"}});
    setCustomerSessionCookies(response, data.session, request);
    return response;
  } catch {
    return NextResponse.json({error: "Could not confirm email right now."}, {status: 503});
  }
}
