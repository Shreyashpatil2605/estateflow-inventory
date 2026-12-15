import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE_NAME } from "@/lib/session-token";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  const isAuthPage = pathname === "/login" || pathname === "/register";
  const isBuilderRoute = pathname.startsWith("/builder");
  const isBuyerRoute = pathname.startsWith("/buyer") || pathname.startsWith("/my-holds");

  if (isAuthPage && session) {
    const dest = session.role === "BUILDER" ? "/builder" : "/buyer";
    return NextResponse.redirect(new URL(dest, req.url));
  }

  if (isBuilderRoute) {
    if (!session) {
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (session.role !== "BUILDER") {
      return NextResponse.redirect(new URL("/buyer", req.url));
    }
  }

  if (isBuyerRoute) {
    if (!session) {
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (session.role !== "BUYER") {
      return NextResponse.redirect(new URL("/builder", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/register",
    "/builder/:path*",
    "/buyer/:path*",
    "/my-holds/:path*",
  ],
};
