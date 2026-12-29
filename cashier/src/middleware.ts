import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const APP_PREFIXES = [
  "/admin",
  "/merchant",
  "/checkout",
  "/account",
  "/login",
  "/setup",
  "/demo",
  "/api",
  "/_next",
  "/mycart",
  "/p",
  "/wp-login",
];

function isStorefrontCheckout(pathname: string) {
  const path = pathname.replace(/\/$/, "") || "/";
  return path === "/checkout" || path === "/checkout/order-received";
}

function isAppPath(pathname: string) {
  if (isStorefrontCheckout(pathname)) return false;
  return APP_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix + "/"));
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/wp-login.php" || pathname === "/wp-login.php/") {
    const url = request.nextUrl.clone();
    url.pathname = "/wp-login";
    return NextResponse.rewrite(url);
  }

  if (pathname === "/my-account" || pathname === "/my-account/" || pathname === "/my-account/index.html") {
    const url = request.nextUrl.clone();
    url.pathname = "/wp-login";
    const next = url.searchParams.get("next") || url.searchParams.get("redirect_to") || "/";
    url.searchParams.set("redirect_to", next);
    return NextResponse.rewrite(url);
  }

  if (pathname === "/my-account/lost-password" || pathname === "/my-account/lost-password/" || pathname === "/my-account/lost-password/index.html") {
    const url = request.nextUrl.clone();
    url.pathname = "/wp-login";
    url.searchParams.set("action", "lostpassword");
    return NextResponse.rewrite(url);
  }

  if (isAppPath(pathname)) return NextResponse.next();

  const last = pathname.split("/").pop() || "";
  if (last.includes(".")) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = pathname === "/" ? "/index.html" : `${pathname.replace(/\/$/, "")}/index.html`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
