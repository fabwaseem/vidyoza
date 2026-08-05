import { NextRequest, NextResponse } from "next/server";

/*
  Every /api/* request is proxied to the backend by the rewrite in
  next.config.ts. This middleware runs first and stamps the shared secret onto
  the outgoing request, proving to the API that the call came through our
  frontend. The header is added server-side — browsers never see the value.

  Set the same value in both apps:
    web:  API_PROXY_SECRET
    api:  FRONTEND_SECRET
*/
export function middleware(request: NextRequest) {
  const secret = process.env.API_PROXY_SECRET;
  if (!secret) return NextResponse.next();

  const headers = new Headers(request.headers);
  headers.set("x-frontend-key", secret);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: "/api/:path*",
};
