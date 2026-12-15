import { NextRequest, NextResponse } from "next/server";
import {
  getSession,
  getSessionCookieOptions,
  requireSession,
  signSessionToken,
} from "@/lib/auth";
import { handleApiError } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { updateAccountSchema } from "@/lib/validators";

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  });

  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  return NextResponse.json({ user });
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireSession(req);
    const body = await req.json();
    const data = updateAccountSchema.parse(body);

    const updatedUser = await prisma.user.update({
      where: { id: session.userId },
      data: { name: data.name },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    const token = await signSessionToken({
      userId: updatedUser.id,
      email: updatedUser.email,
      name: updatedUser.name,
      role: updatedUser.role,
    });

    const response = NextResponse.json({ user: updatedUser });
    const cookieOptions = getSessionCookieOptions(req);
    response.cookies.set(cookieOptions.name, token, cookieOptions);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
