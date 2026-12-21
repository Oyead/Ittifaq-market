import { NextResponse } from "next/server";

import { applySetCookies, exchangeRefreshCookie } from "@/lib/auth-session";

export async function POST(request: Request) {
  const result = await exchangeRefreshCookie({
    cookieHeader: request.headers.get("cookie") ?? undefined,
    origin: request.headers.get("origin") ?? undefined,
    referer: request.headers.get("referer") ?? undefined,
    userAgent: request.headers.get("user-agent") ?? undefined,
    forwardedFor: request.headers.get("x-forwarded-for") ?? undefined,
  });

  if (!result.ok) {
    const status = result.status === 401 || result.status === 403 ? 401 : result.status;
    const response = NextResponse.json(
      { user: null, accessToken: null },
      { status },
    );
    // Forward backend Set-Cookie (e.g. clear/rotated refresh cookie) to browser.
    applySetCookies(response, result.setCookies);
    response.headers.set("Cache-Control", "no-store");
    return response;
  }

  const response = NextResponse.json(result.data, { status: 200 });
  applySetCookies(response, result.setCookies);
  response.headers.set("Cache-Control", "no-store");
  return response;
}
