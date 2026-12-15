import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession, requireRole } from "@/lib/auth";
import { unitUpdateSchema } from "@/lib/validators";
import { calculatePricePerSqFt } from "@/lib/format";
import { ApiError, handleApiError } from "@/lib/api-response";
import { releaseExpiredHolds } from "@/lib/hold-service";

interface RouteParams {
  params: Promise<{ unitId: string }>;
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await requireSession(req);
    const { unitId } = await params;

    await releaseExpiredHolds();

    const unit = await prisma.unit.findUnique({
      where: { id: unitId },
      include: {
        tower: {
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
          },
        },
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
    });

    if (!unit) {
      throw new ApiError(404, "Unit not found.");
    }

    if (
      session.role === "BUILDER" &&
      unit.tower.project.builderId !== session.userId
    ) {
      throw new ApiError(403, "You do not have permission to view this unit.");
    }

    const activeHold = unit.holds[0] ?? null;
    const numericPrice = Number(unit.price);

    return NextResponse.json({
      unit: {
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
        tower: {
          id: unit.tower.id,
          name: unit.tower.name,
          code: unit.tower.code,
        },
        project: {
          id: unit.tower.project.id,
          name: unit.tower.project.name,
          city: unit.tower.project.city,
          area: unit.tower.project.area,
        },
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
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await requireRole("BUILDER", req);
    const { unitId } = await params;
    const body = await req.json();
    const data = unitUpdateSchema.parse(body);

    const existing = await prisma.unit.findUnique({
      where: { id: unitId },
      include: {
        tower: {
          include: {
            project: { select: { builderId: true } },
          },
        },
      },
    });

    if (!existing) {
      throw new ApiError(404, "Unit not found.");
    }
    if (existing.tower.project.builderId !== session.userId) {
      throw new ApiError(403, "You can only edit units in your own projects.");
    }

    const updated = await prisma.$transaction(async (tx) => {
      // Lock unit row to prevent racing with buyer hold/release
      await tx.$queryRaw`
        SELECT id FROM "Unit" WHERE id = ${unitId} FOR UPDATE
      `;

      // If builder marks an ON_HOLD unit as AVAILABLE or BOOKED, close any active hold cleanly
      if (data.status === "AVAILABLE" || data.status === "BOOKED") {
        await tx.unitHold.updateMany({
          where: { unitId, status: "ACTIVE" },
          data: {
            status: data.status === "BOOKED" ? "CONVERTED" : "RELEASED",
            releasedAt: new Date(),
          },
        });
      }

      const unit = await tx.unit.update({
        where: { id: unitId },
        data: {
          ...(data.bhk !== undefined ? { bhk: data.bhk } : {}),
          ...(data.carpetArea !== undefined ? { carpetArea: data.carpetArea } : {}),
          ...(data.price !== undefined ? { price: data.price } : {}),
          ...(data.facing !== undefined ? { facing: data.facing } : {}),
          ...(data.status !== undefined ? { status: data.status } : {}),
        },
      });

      return unit;
    });

    const numericPrice = Number(updated.price);

    return NextResponse.json({
      unit: {
        ...updated,
        price: numericPrice,
        pricePerSqFt: calculatePricePerSqFt(numericPrice, updated.carpetArea),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
