import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { calculatePricePerSqFt } from "@/lib/format";
import {
  MAX_ACTIVE_HOLDS_PER_BUYER,
  releaseExpiredHolds,
} from "@/lib/hold-service";
import { handleApiError } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    const session = await requireRole("BUYER", req);
    const expiredReleasedCount = await releaseExpiredHolds();

    const activeHolds = await prisma.unitHold.findMany({
      where: {
        buyerId: session.userId,
        status: "ACTIVE",
      },
      orderBy: { heldAt: "desc" },
      include: {
        unit: {
          include: {
            tower: {
              include: {
                project: {
                  select: {
                    id: true,
                    name: true,
                    city: true,
                    area: true,
                    possessionDate: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    const formatted = activeHolds.map((hold) => {
      const numericPrice = Number(hold.unit.price);
      return {
        id: hold.id,
        status: hold.status,
        heldAt: hold.heldAt,
        expiresAt: hold.expiresAt,
        unit: {
          id: hold.unit.id,
          unitNumber: hold.unit.unitNumber,
          floor: hold.unit.floor,
          unitPosition: hold.unit.unitPosition,
          bhk: hold.unit.bhk,
          carpetArea: hold.unit.carpetArea,
          price: numericPrice,
          pricePerSqFt: calculatePricePerSqFt(numericPrice, hold.unit.carpetArea),
          facing: hold.unit.facing,
          status: hold.unit.status,
        },
        tower: {
          id: hold.unit.tower.id,
          name: hold.unit.tower.name,
          code: hold.unit.tower.code,
        },
        project: hold.unit.tower.project,
      };
    });

    return NextResponse.json({
      holds: formatted,
      activeCount: formatted.length,
      maxAllowed: MAX_ACTIVE_HOLDS_PER_BUYER,
      expiredReleasedCount,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
