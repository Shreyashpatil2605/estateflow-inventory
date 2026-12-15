import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api-response";
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
  type SessionUser,
} from "@/lib/session-token";

export { SESSION_COOKIE_NAME, signSessionToken, verifySessionToken };
export type { SessionUser };

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function getSession(
  req?: NextRequest
): Promise<SessionUser | null> {
  let token: string | undefined;
  if (req) {
    token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  } else {
    const cookieStore = await cookies();
    token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  }
  if (!token) {
    return null;
  }
  return verifySessionToken(token);
}

export async function requireSession(req?: NextRequest): Promise<SessionUser> {
  const session = await getSession(req);
  if (!session) {
    throw new ApiError(401, "Authentication required. Please log in.");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, name: true, role: true },
  });

  if (!user) {
    throw new ApiError(401, "Session is no longer valid. Please log in again.");
  }

  return {
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  };
}

export async function requireRole(
  role: Role,
  req?: NextRequest
): Promise<SessionUser> {
  const session = await requireSession(req);
  if (session.role !== role) {
    throw new ApiError(
      403,
      `Access denied. This action requires ${role} permissions.`
    );
  }
  return session;
}

export function getSessionCookieOptions(req?: NextRequest) {
  const forwardedProto = req?.headers.get("x-forwarded-proto");
  const isHttps = req
    ? req.nextUrl.protocol === "https:" || forwardedProto === "https"
    : process.env.NODE_ENV === "production";

  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  };
}
