import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleApiError } from "@/lib/api-response";
import { releaseExpiredHolds } from "@/lib/hold-service";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await requireRole("BUILDER", req);
    await releaseExpiredHolds();

    const [units, releasedHolds] = await Promise.all([
      prisma.unit.findMany({
        where: {
          status: { in: ["BOOKED", "ON_HOLD"] },
          tower: {
            project: {
              builderId: session.userId,
            },
          },
        },
        orderBy: { updatedAt: "desc" },
        include: {
          tower: {
            select: {
              id: true,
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
          holds: {
            orderBy: { heldAt: "desc" },
            take: 1,
            include: {
              buyer: {
                select: {
                  name: true,
                  email: true,
                },
              },
            },
          },
        },
      }),
      prisma.unitHold.findMany({
        where: {
          status: "RELEASED",
          unit: {
            tower: {
              project: {
                builderId: session.userId,
              },
            },
          },
        },
        orderBy: { releasedAt: "desc" },
        take: 25,
        include: {
          buyer: {
            select: {
              name: true,
              email: true,
            },
          },
          unit: {
            select: {
              id: true,
              unitNumber: true,
              bhk: true,
              floor: true,
              carpetArea: true,
              price: true,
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
      }),
    ]);

    const activeAndBooked = units.map((u) => {
      const latestHold = u.holds[0] ?? null;
      const isBooked = u.status === "BOOKED";
      return {
        id: latestHold ? `HOLD-${latestHold.id.slice(-6).toUpperCase()}` : `UNIT-${u.id.slice(-6).toUpperCase()}`,
        unitId: u.id,
        buyerName: latestHold?.buyer.name ?? "Direct Builder Allocation",
        buyerEmail: latestHold?.buyer.email ?? session.email,
        projectName: u.tower.project.name,
        towerName: u.tower.name,
        towerCode: u.tower.code,
        unitNumber: u.unitNumber,
        bhk: u.bhk,
        floor: u.floor,
        carpetArea: u.carpetArea,
        bookingAmount: Number(u.price),
        bookingDate: (latestHold?.heldAt ?? u.updatedAt).toISOString(),
        status: (isBooked ? "CONFIRMED" : "PENDING") as
          | "CONFIRMED"
          | "PENDING"
          | "CANCELLED",
        notes: isBooked
          ? latestHold?.status === "CONVERTED"
            ? "Buyer hold converted to confirmed booking."
            : "Unit marked Booked by builder."
          : `Active 24h buyer hold (expires ${latestHold ? new Date(latestHold.expiresAt).toLocaleString("en-IN") : "soon"}).`,
      };
    });

    const cancelledRecords = releasedHolds.map((h) => ({
      id: `REL-${h.id.slice(-6).toUpperCase()}`,
      unitId: h.unit.id,
      buyerName: h.buyer.name,
      buyerEmail: h.buyer.email,
      projectName: h.unit.tower.project.name,
      towerName: h.unit.tower.name,
      towerCode: h.unit.tower.code,
      unitNumber: h.unit.unitNumber,
      bhk: h.unit.bhk,
      floor: h.unit.floor,
      carpetArea: h.unit.carpetArea,
      bookingAmount: Number(h.unit.price),
      bookingDate: (h.releasedAt ?? h.updatedAt).toISOString(),
      status: "CANCELLED" as const,
      notes: "Buyer hold released or expired; unit returned to Available.",
    }));

    const bookings = [...activeAndBooked, ...cancelledRecords].sort(
      (a, b) =>
        new Date(b.bookingDate).getTime() - new Date(a.bookingDate).getTime()
    );

    const summary = {
      total: bookings.length,
      confirmed: bookings.filter((b) => b.status === "CONFIRMED").length,
      pending: bookings.filter((b) => b.status === "PENDING").length,
      cancelled: bookings.filter((b) => b.status === "CANCELLED").length,
      confirmedValue: bookings
        .filter((b) => b.status === "CONFIRMED")
        .reduce((sum, b) => sum + b.bookingAmount, 0),
    };

    return NextResponse.json({
      bookings,
      summary,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
