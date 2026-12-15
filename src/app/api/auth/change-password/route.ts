import { NextRequest, NextResponse } from "next/server";
import { hashPassword, requireSession, verifyPassword } from "@/lib/auth";
import { ApiError, handleApiError } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { changePasswordSchema } from "@/lib/validators";

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(req);
    const body = await req.json();
    const data = changePasswordSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { id: true, passwordHash: true },
    });

    if (!user) {
      throw new ApiError(401, "Session is no longer valid. Please log in again.");
    }

    const valid = await verifyPassword(data.currentPassword, user.passwordHash);
    if (!valid) {
      throw new ApiError(400, "Current password is incorrect.");
    }

    const newHash = await hashPassword(data.newPassword);

    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: newHash },
    });

    return NextResponse.json({ message: "Password updated successfully." });
  } catch (error) {
    return handleApiError(error);
  }
}
