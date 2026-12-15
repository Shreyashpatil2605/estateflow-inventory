import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { generateUnitsSchema } from "@/lib/validators";
import { formatUnitNumber } from "@/lib/format";
import { ApiError, handleApiError } from "@/lib/api-response";

interface RouteParams {
  params: Promise<{ towerId: string }>;
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await requireRole("BUILDER", req);
    const { towerId } = await params;
    const body = await req.json();
    const data = generateUnitsSchema.parse(body);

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
      throw new ApiError(
        403,
        "You can only generate units for towers in your own projects."
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const existingUnits = await tx.unit.findMany({
        where: { towerId },
        select: { unitNumber: true, floor: true, unitPosition: true },
      });

      const existingNumbers = new Set(existingUnits.map((u) => u.unitNumber));
      const existingPositions = new Set(
        existingUnits.map((u) => `${u.floor}:${u.unitPosition}`)
      );

      const unitsToCreate: {
        unitNumber: string;
        floor: number;
        unitPosition: number;
        bhk: number;
        carpetArea: number;
        price: number;
        facing: typeof data.defaultFacing;
        status: "AVAILABLE";
        towerId: string;
      }[] = [];

      let skippedCount = 0;

      for (let floor = 1; floor <= data.floors; floor += 1) {
        for (let pos = 1; pos <= data.unitsPerFloor; pos += 1) {
          const unitNumber = formatUnitNumber(tower.code, floor, pos);
          const posKey = `${floor}:${pos}`;

          if (existingNumbers.has(unitNumber) || existingPositions.has(posKey)) {
            skippedCount += 1;
            continue;
          }

          existingNumbers.add(unitNumber);
          existingPositions.add(posKey);

          unitsToCreate.push({
            unitNumber,
            floor,
            unitPosition: pos,
            bhk: data.defaultBhk,
            carpetArea: data.defaultCarpetArea,
            price: data.defaultPrice,
            facing: data.defaultFacing,
            status: "AVAILABLE",
            towerId,
          });
        }
      }

      if (unitsToCreate.length > 0) {
        await tx.unit.createMany({
          data: unitsToCreate,
          skipDuplicates: true,
        });
      }

      const updatedTower = await tx.tower.update({
        where: { id: towerId },
        data: {
          totalFloors: Math.max(tower.totalFloors, data.floors),
          unitsPerFloor: Math.max(tower.unitsPerFloor, data.unitsPerFloor),
        },
      });

      const totalUnits = await tx.unit.count({ where: { towerId } });

      return {
        tower: updatedTower,
        createdCount: unitsToCreate.length,
        skippedCount,
        totalUnits,
      };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
