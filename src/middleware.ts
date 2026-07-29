import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { TOKEN_COOKIE } from "@/lib/auth";
import {
  ROLE_COOKIE,
  canAccessPath,
  getDefaultPathForRole,
  normalizeRole,
} from "@/lib/roles";

export function middleware(request: NextRequest) {
  const token = request.cookies.get(TOKEN_COOKIE)?.value;
  const role = normalizeRole(request.cookies.get(ROLE_COOKIE)?.value);
  const isLoggedIn = Boolean(token && role);
  const isLoginPage = request.nextUrl.pathname === "/login";
  const pathname = request.nextUrl.pathname;

  if (!isLoggedIn && !isLoginPage) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (isLoggedIn && isLoginPage) {
    return NextResponse.redirect(
      new URL(getDefaultPathForRole(role!), request.url),
    );
  }

  if (isLoggedIn && role && !canAccessPath(role, pathname)) {
    return NextResponse.redirect(
      new URL(getDefaultPathForRole(role), request.url),
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|external-api|_next/static|_next/image|favicon.ico).*)"],
};
