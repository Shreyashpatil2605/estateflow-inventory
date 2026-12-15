import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { handleApiError } from "@/lib/api-response";
import { releaseExpiredHolds } from "@/lib/hold-service";

export async function GET(req: NextRequest) {
  try {
    const session = await requireRole("BUILDER", req);
    await releaseExpiredHolds();

    const projects = await prisma.project.findMany({
      where: { builderId: session.userId },
      orderBy: { name: "asc" },
      include: {
        towers: {
          orderBy: { name: "asc" },
          include: {
            units: {
              select: { status: true },
            },
          },
        },
      },
    });

    let totalTowers = 0;
    let totalUnits = 0;
    let availableUnits = 0;
    let onHoldUnits = 0;
    let bookedUnits = 0;

    const towerStats: {
      towerId: string;
      towerName: string;
      towerCode: string;
      projectId: string;
      projectName: string;
      totalFloors: number;
      totalUnits: number;
      availableUnits: number;
      onHoldUnits: number;
      bookedUnits: number;
    }[] = [];

    for (const project of projects) {
      totalTowers += project.towers.length;
      for (const tower of project.towers) {
        const tTotal = tower.units.length;
        const tAvail = tower.units.filter((u) => u.status === "AVAILABLE").length;
        const tHold = tower.units.filter((u) => u.status === "ON_HOLD").length;
        const tBooked = tower.units.filter((u) => u.status === "BOOKED").length;

        totalUnits += tTotal;
        availableUnits += tAvail;
        onHoldUnits += tHold;
        bookedUnits += tBooked;

        towerStats.push({
          towerId: tower.id,
          towerName: tower.name,
          towerCode: tower.code,
          projectId: project.id,
          projectName: project.name,
          totalFloors: tower.totalFloors,
          totalUnits: tTotal,
          availableUnits: tAvail,
          onHoldUnits: tHold,
          bookedUnits: tBooked,
        });
      }
    }

    return NextResponse.json({
      summary: {
        totalProjects: projects.length,
        totalTowers,
        totalUnits,
        availableUnits,
        onHoldUnits,
        bookedUnits,
      },
      towerStats,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
