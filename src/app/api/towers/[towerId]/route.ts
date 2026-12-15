import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { towerSchema } from "@/lib/validators";
import { ApiError, handleApiError } from "@/lib/api-response";

interface RouteParams {
  params: Promise<{ towerId: string }>;
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await requireRole("BUILDER", req);
    const { towerId } = await params;
    const body = await req.json();
    const data = towerSchema.partial().parse(body);

    const tower = await prisma.tower.findUnique({
      where: { id: towerId },
      include: {
        project: { select: { builderId: true } },
      },
    });

    if (!tower) {
      throw new ApiError(404, "Tower not found.");
    }
    if (tower.project.builderId !== session.userId) {
      throw new ApiError(403, "You can only edit towers in your own projects.");
    }

    const updated = await prisma.tower.update({
      where: { id: towerId },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.code !== undefined ? { code: data.code } : {}),
      },
    });

    return NextResponse.json({ tower: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await requireRole("BUILDER", req);
    const { towerId } = await params;

    const tower = await prisma.tower.findUnique({
      where: { id: towerId },
      include: {
        project: { select: { builderId: true } },
      },
    });

    if (!tower) {
      throw new ApiError(404, "Tower not found.");
    }
    if (tower.project.builderId !== session.userId) {
      throw new ApiError(403, "You can only delete towers in your own projects.");
    }

    await prisma.$transaction(async (tx) => {
      const lockedTower = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM "Tower" WHERE id = ${towerId} FOR UPDATE
      `;
      if (!lockedTower[0]) {
        throw new ApiError(404, "Tower not found.");
      }

      const blockedUnits = await tx.$queryRaw<{ id: string }[]>`
        SELECT id
        FROM "Unit"
        WHERE "towerId" = ${towerId}
          AND status IN ('BOOKED'::"UnitStatus", 'ON_HOLD'::"UnitStatus")
        FOR UPDATE
      `;

      if (blockedUnits.length > 0) {
        throw new ApiError(
          409,
          `Cannot delete "${tower.name}" because ${blockedUnits.length} unit(s) are currently booked or on hold.`
        );
      }

      await tx.tower.delete({ where: { id: towerId } });
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
