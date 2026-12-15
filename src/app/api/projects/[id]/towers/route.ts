import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession, requireRole } from "@/lib/auth";
import { towerSchema } from "@/lib/validators";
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
      select: { id: true, builderId: true },
    });

    if (!project) {
      throw new ApiError(404, "Project not found.");
    }
    if (session.role === "BUILDER" && project.builderId !== session.userId) {
      throw new ApiError(403, "You do not have access to this project's towers.");
    }

    const towers = await prisma.tower.findMany({
      where: { projectId: id },
      orderBy: { name: "asc" },
      include: {
        units: {
          select: { status: true },
        },
      },
    });

    return NextResponse.json({
      towers: towers.map((t) => ({
        id: t.id,
        name: t.name,
        code: t.code,
        totalFloors: t.totalFloors,
        unitsPerFloor: t.unitsPerFloor,
        totalUnits: t.units.length,
        availableUnits: t.units.filter((u) => u.status === "AVAILABLE").length,
        onHoldUnits: t.units.filter((u) => u.status === "ON_HOLD").length,
        bookedUnits: t.units.filter((u) => u.status === "BOOKED").length,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await requireRole("BUILDER", req);
    const { id } = await params;
    const body = await req.json();
    const data = towerSchema.parse(body);

    const project = await prisma.project.findUnique({
      where: { id },
      select: { id: true, builderId: true },
    });

    if (!project) {
      throw new ApiError(404, "Project not found.");
    }
    if (project.builderId !== session.userId) {
      throw new ApiError(403, "You can only add towers to your own projects.");
    }

    const tower = await prisma.tower.create({
      data: {
        name: data.name,
        code: data.code,
        projectId: id,
      },
    });

    return NextResponse.json({ tower }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
