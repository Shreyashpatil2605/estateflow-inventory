import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleApiError } from "@/lib/api-response";
import { releaseExpiredHolds } from "@/lib/hold-service";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    await requireRole("BUILDER", req);
    await releaseExpiredHolds();

    const buyersRaw = await prisma.user.findMany({
      where: { role: "BUYER" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        holds: {
          orderBy: { heldAt: "desc" },
          include: {
            unit: {
              select: {
                id: true,
                unitNumber: true,
                bhk: true,
                price: true,
                status: true,
                tower: {
                  select: {
                    name: true,
                    code: true,
                    project: {
                      select: {
                        id: true,
                        name: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const buyers = buyersRaw.map((b) => {
      const activeHolds = b.holds.filter((h) => h.status === "ACTIVE");
      const latestHold = b.holds[0] ?? null;
      const assignedProject = latestHold
        ? latestHold.unit.tower.project.name
        : "No Project Yet";

      const status: "HOLDING" | "ACTIVE" | "INACTIVE" =
        activeHolds.length > 0
          ? "HOLDING"
          : b.holds.length > 0 || b.createdAt >= monthStart
          ? "ACTIVE"
          : "INACTIVE";

      return {
        id: b.id,
        name: b.name,
        email: b.email,
        assignedProject,
        unitsOnHold: activeHolds.length,
        totalHoldsPlaced: b.holds.length,
        registrationDate: b.createdAt.toISOString(),
        status,
        holdHistory: b.holds.map((h) => ({
          id: h.id,
          unitNumber: h.unit.unitNumber,
          bhk: h.unit.bhk,
          price: Number(h.unit.price),
          projectName: h.unit.tower.project.name,
          towerName: h.unit.tower.name,
          status: h.status,
          heldAt: h.heldAt.toISOString(),
          expiresAt: h.expiresAt.toISOString(),
          releasedAt: h.releasedAt ? h.releasedAt.toISOString() : null,
        })),
      };
    });

    const stats = {
      total: buyers.length,
      active: buyers.filter((b) => b.status !== "INACTIVE").length,
      withHolds: buyers.filter((b) => b.unitsOnHold > 0).length,
      registeredThisMonth: buyers.filter(
        (b) => new Date(b.registrationDate) >= monthStart
      ).length,
    };

    return NextResponse.json({
      buyers,
      stats,
      updatedAt: now.toISOString(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
