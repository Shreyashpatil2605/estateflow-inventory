import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { calculatePricePerSqFt } from "@/lib/format";
import { ApiError, handleApiError } from "@/lib/api-response";
import { releaseExpiredHolds } from "@/lib/hold-service";

interface RouteParams {
  params: Promise<{ towerId: string }>;
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await requireSession(req);
    const { towerId } = await params;

    await releaseExpiredHolds();

    const tower = await prisma.tower.findUnique({
      where: { id: towerId },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            city: true,
            area: true,
            builderId: true,
          },
        },
        units: {
          orderBy: [{ floor: "asc" }, { unitPosition: "asc" }],
          include: {
            holds: {
              where: { status: "ACTIVE" },
              select: {
                id: true,
                buyerId: true,
                heldAt: true,
                expiresAt: true,
                buyer: {
                  select: { name: true, email: true },
                },
              },
            },
          },
        },
      },
    });

    if (!tower) {
      throw new ApiError(404, "Tower not found.");
    }

    if (
      session.role === "BUILDER" &&
      tower.project.builderId !== session.userId
    ) {
      throw new ApiError(
        403,
        "You do not have permission to view this tower's builder inventory."
      );
    }

    const units = tower.units.map((unit) => {
      const activeHold = unit.holds[0] ?? null;
      const numericPrice = Number(unit.price);

      return {
        id: unit.id,
        unitNumber: unit.unitNumber,
        floor: unit.floor,
        unitPosition: unit.unitPosition,
        bhk: unit.bhk,
        carpetArea: unit.carpetArea,
        price: numericPrice,
        pricePerSqFt: calculatePricePerSqFt(numericPrice, unit.carpetArea),
        facing: unit.facing,
        status: unit.status,
        isHeldByCurrentUser: activeHold
          ? activeHold.buyerId === session.userId
          : false,
        activeHold:
          session.role === "BUILDER" && activeHold
            ? {
                id: activeHold.id,
                heldAt: activeHold.heldAt,
                expiresAt: activeHold.expiresAt,
                buyerName: activeHold.buyer.name,
                buyerEmail: activeHold.buyer.email,
              }
            : null,
      };
    });

    return NextResponse.json({
      tower: {
        id: tower.id,
        name: tower.name,
        code: tower.code,
        totalFloors: tower.totalFloors,
        unitsPerFloor: tower.unitsPerFloor,
        project: {
          id: tower.project.id,
          name: tower.project.name,
          city: tower.project.city,
          area: tower.project.area,
        },
      },
      units,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
