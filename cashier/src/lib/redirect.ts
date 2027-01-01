import { NextResponse } from "next/server";

export function redirectTo(request: Request, path: string) {
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") || new URL(request.url).protocol.replace(":", "") || "http";
  const base = host ? `${proto}://${host}` : request.url;
  return NextResponse.redirect(new URL(path, base), 303);
}
