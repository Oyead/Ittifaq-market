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
    // Forward backend Set-Cookie only when we actually had a refresh cookie to
    // exchange (real invalid/rotated session). Avoid forwarding "missing token"
    // clear-cookie responses on origins that never held the refresh cookie.
    const cookieHeader = request.headers.get("cookie") ?? "";
    const refreshName = process.env.REFRESH_COOKIE_NAME ?? "ittifaq_refresh";
    const hadRefreshCookie = cookieHeader.split(/;\s*/).some((p) => p.startsWith(`${refreshName}=`) && p.length > refreshName.length + 1);
    if (result.setCookies.length > 0 && hadRefreshCookie) {
      applySetCookies(response, result.setCookies);
    }
    response.headers.set("Cache-Control", "no-store");
    return response;
  }

  const response = NextResponse.json(result.data, { status: 200 });
  applySetCookies(response, result.setCookies);
  response.headers.set("Cache-Control", "no-store");
  return response;
}
