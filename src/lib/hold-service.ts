import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api-response";

export const MAX_ACTIVE_HOLDS_PER_BUYER = 2;
export const HOLD_DURATION_HOURS = 24;
export const HOLD_DURATION_MS = HOLD_DURATION_HOURS * 60 * 60 * 1000;

/**
 * Atomically releases all ACTIVE holds whose expiresAt timestamp has passed,
 * returning any corresponding ON_HOLD units back to AVAILABLE.
 */
export async function releaseExpiredHolds(): Promise<number> {
  const releasedCount = await prisma.$executeRaw`
    WITH expired AS (
      UPDATE "UnitHold"
      SET status = 'RELEASED',
          "releasedAt" = NOW(),
          "updatedAt" = NOW()
      WHERE status = 'ACTIVE'
        AND "expiresAt" <= NOW()
      RETURNING "unitId"
    )
    UPDATE "Unit" u
    SET status = 'AVAILABLE',
        "updatedAt" = NOW()
    FROM expired
    WHERE u.id = expired."unitId"
      AND u.status = 'ON_HOLD'
  `;
  return Number(releasedCount);
}

/**
 * Atomically places a hold on an AVAILABLE unit for a buyer.
 *
 * Concurrency guarantees:
 * 1. Locks the buyer's User row (FOR UPDATE) to serialize concurrent hold attempts
 *    by the same buyer and enforce the 2-unit maximum atomically.
 * 2. Locks the target Unit row (FOR UPDATE) to serialize concurrent hold attempts
 *    on the same unit by different buyers.
 * 3. Backed by PostgreSQL partial unique index ("UnitHold_unitId_active_key")
 *    on UnitHold(unitId) WHERE status = 'ACTIVE'.
 */
export async function holdUnitForBuyer(unitId: string, buyerId: string) {
  await releaseExpiredHolds();

  return prisma.$transaction(
    async (tx) => {
      // Lock buyer row first (consistent lock order: User -> Unit)
      const lockedBuyers = await tx.$queryRaw<{ id: string; role: string }[]>`
        SELECT id, role::text AS role
        FROM "User"
        WHERE id = ${buyerId}
        FOR UPDATE
      `;

      const buyer = lockedBuyers[0];
      if (!buyer || buyer.role !== "BUYER") {
        throw new ApiError(403, "Only registered buyers can hold units.");
      }

      // Lock target unit row
      const lockedUnits = await tx.$queryRaw<
        { id: string; status: string; unitNumber: string }[]
      >`
        SELECT id, status::text AS status, "unitNumber"
        FROM "Unit"
        WHERE id = ${unitId}
        FOR UPDATE
      `;

      const unit = lockedUnits[0];
      if (!unit) {
        throw new ApiError(404, "Unit not found.");
      }

      if (unit.status === "BOOKED") {
        throw new ApiError(
          409,
          `Unit ${unit.unitNumber} is already booked and cannot be held.`
        );
      }

      if (unit.status === "ON_HOLD") {
        const existingHold = await tx.unitHold.findFirst({
          where: { unitId, status: "ACTIVE" },
          select: { id: true, buyerId: true, expiresAt: true },
        });
        if (existingHold && existingHold.expiresAt <= new Date()) {
          await tx.unitHold.update({
            where: { id: existingHold.id },
            data: { status: "RELEASED", releasedAt: new Date() },
          });
        } else {
          if (existingHold?.buyerId === buyerId) {
            throw new ApiError(
              409,
              `You already hold unit ${unit.unitNumber}.`
            );
          }
          throw new ApiError(
            409,
            `Unit ${unit.unitNumber} is currently on hold by another buyer.`
          );
        }
      }

      // Enforce maximum 2 simultaneous holds atomically under User row lock
      const activeHoldsCount = await tx.unitHold.count({
        where: {
          buyerId,
          status: "ACTIVE",
        },
      });

      if (activeHoldsCount >= MAX_ACTIVE_HOLDS_PER_BUYER) {
        throw new ApiError(
          409,
          `You can hold a maximum of ${MAX_ACTIVE_HOLDS_PER_BUYER} units simultaneously. Please release an existing hold first.`
        );
      }

      const hold = await tx.unitHold.create({
        data: {
          unitId,
          buyerId,
          status: "ACTIVE",
          expiresAt: new Date(Date.now() + HOLD_DURATION_MS),
        },
      });

      const updatedUnit = await tx.unit.update({
        where: { id: unitId },
        data: { status: "ON_HOLD" },
        include: {
          tower: {
            include: {
              project: {
                select: {
                  id: true,
                  name: true,
                  city: true,
                  area: true,
                },
              },
            },
          },
        },
      });

      return { hold, unit: updatedUnit };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
      maxWait: 5000,
      timeout: 10000,
    }
  );
}

/**
 * Atomically releases a buyer's own active hold on a unit, returning it to AVAILABLE.
 */
export async function releaseUnitHoldForBuyer(unitId: string, buyerId: string) {
  return prisma.$transaction(
    async (tx) => {
      const lockedUnits = await tx.$queryRaw<
        { id: string; status: string; unitNumber: string }[]
      >`
        SELECT id, status::text AS status, "unitNumber"
        FROM "Unit"
        WHERE id = ${unitId}
        FOR UPDATE
      `;

      const unit = lockedUnits[0];
      if (!unit) {
        throw new ApiError(404, "Unit not found.");
      }

      const activeHold = await tx.unitHold.findFirst({
        where: { unitId, status: "ACTIVE" },
      });

      if (!activeHold) {
        throw new ApiError(
          409,
          `Unit ${unit.unitNumber} does not have an active hold to release.`
        );
      }

      if (activeHold.buyerId !== buyerId) {
        throw new ApiError(
          403,
          "You cannot release another buyer's hold."
        );
      }

      const releasedHold = await tx.unitHold.update({
        where: { id: activeHold.id },
        data: {
          status: "RELEASED",
          releasedAt: new Date(),
        },
      });

      const updatedUnit = await tx.unit.update({
        where: { id: unitId },
        data: { status: "AVAILABLE" },
      });

      return { hold: releasedHold, unit: updatedUnit };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
      maxWait: 5000,
      timeout: 10000,
    }
  );
}
