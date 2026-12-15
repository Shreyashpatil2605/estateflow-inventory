import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession, requireRole } from "@/lib/auth";
import { projectSchema } from "@/lib/validators";
import { ApiError, handleApiError } from "@/lib/api-response";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await requireSession(req);
    const { id } = await params;

    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        builder: {
          select: { id: true, name: true, email: true },
        },
        towers: {
          orderBy: { name: "asc" },
          include: {
            units: {
              select: {
                id: true,
                status: true,
                price: true,
              },
            },
          },
        },
      },
    });

    if (!project) {
      throw new ApiError(404, "Project not found.");
    }

    if (session.role === "BUILDER" && project.builderId !== session.userId) {
      throw new ApiError(403, "You do not have access to manage this project.");
    }

    const towers = project.towers.map((tower) => {
      const totalUnits = tower.units.length;
      const availableUnits = tower.units.filter((u) => u.status === "AVAILABLE").length;
      const onHoldUnits = tower.units.filter((u) => u.status === "ON_HOLD").length;
      const bookedUnits = tower.units.filter((u) => u.status === "BOOKED").length;
      const minPrice = tower.units.reduce<number | null>((min, u) => {
        const p = Number(u.price);
        return min === null || p < min ? p : min;
      }, null);

      return {
        id: tower.id,
        name: tower.name,
        code: tower.code,
        totalFloors: tower.totalFloors,
        unitsPerFloor: tower.unitsPerFloor,
        totalUnits,
        availableUnits,
        onHoldUnits,
        bookedUnits,
        startingPrice: minPrice,
      };
    });

    return NextResponse.json({
      project: {
        id: project.id,
        name: project.name,
        city: project.city,
        area: project.area,
        description: project.description,
        possessionDate: project.possessionDate,
        coverImage: project.coverImage,
        builder: {
          id: project.builder.id,
          name: project.builder.name,
        },
        towers,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await requireRole("BUILDER", req);
    const { id } = await params;
    const body = await req.json();
    const data = projectSchema.partial().parse(body);

    const existing = await prisma.project.findUnique({
      where: { id },
      select: { id: true, builderId: true },
    });

    if (!existing) {
      throw new ApiError(404, "Project not found.");
    }
    if (existing.builderId !== session.userId) {
      throw new ApiError(403, "You can only edit your own projects.");
    }

    const updated = await prisma.project.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.city !== undefined ? { city: data.city } : {}),
        ...(data.area !== undefined ? { area: data.area } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.possessionDate !== undefined
          ? { possessionDate: new Date(data.possessionDate) }
          : {}),
        ...(data.coverImage !== undefined ? { coverImage: data.coverImage } : {}),
      },
    });

    return NextResponse.json({ project: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await requireRole("BUILDER", req);
    const { id } = await params;

    const project = await prisma.project.findUnique({
      where: { id },
      select: { id: true, builderId: true, name: true },
    });

    if (!project) {
      throw new ApiError(404, "Project not found.");
    }
    if (project.builderId !== session.userId) {
      throw new ApiError(403, "You can only delete your own projects.");
    }

    await prisma.$transaction(async (tx) => {
      const lockedProject = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM "Project" WHERE id = ${id} FOR UPDATE
      `;
      if (!lockedProject[0]) {
        throw new ApiError(404, "Project not found.");
      }

      const blockedUnits = await tx.$queryRaw<{ id: string }[]>`
        SELECT u.id
        FROM "Unit" u
        INNER JOIN "Tower" t ON u."towerId" = t.id
        WHERE t."projectId" = ${id}
          AND u.status IN ('BOOKED'::"UnitStatus", 'ON_HOLD'::"UnitStatus")
        FOR UPDATE OF u
      `;

      if (blockedUnits.length > 0) {
        throw new ApiError(
          409,
          `Cannot delete "${project.name}" because ${blockedUnits.length} unit(s) are currently booked or on hold.`
        );
      }

      await tx.project.delete({ where: { id } });
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
