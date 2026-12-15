import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession, requireRole } from "@/lib/auth";
import { projectSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(req);
    const search = req.nextUrl.searchParams.get("q")?.trim() || "";

    const where =
      session.role === "BUILDER"
        ? {
            builderId: session.userId,
            ...(search
              ? {
                  OR: [
                    { name: { contains: search, mode: "insensitive" as const } },
                    { city: { contains: search, mode: "insensitive" as const } },
                    { area: { contains: search, mode: "insensitive" as const } },
                  ],
                }
              : {}),
          }
        : search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" as const } },
              { city: { contains: search, mode: "insensitive" as const } },
              { area: { contains: search, mode: "insensitive" as const } },
            ],
          }
        : {};

    const projects = await prisma.project.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        builder: {
          select: { id: true, name: true },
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

    const formatted = projects.map((project) => {
      let totalUnits = 0;
      let availableUnits = 0;
      let onHoldUnits = 0;
      let bookedUnits = 0;
      let minPrice: number | null = null;

      for (const tower of project.towers) {
        for (const unit of tower.units) {
          totalUnits += 1;
          if (unit.status === "AVAILABLE") availableUnits += 1;
          if (unit.status === "ON_HOLD") onHoldUnits += 1;
          if (unit.status === "BOOKED") bookedUnits += 1;

          const numericPrice = Number(unit.price);
          if (minPrice === null || numericPrice < minPrice) {
            minPrice = numericPrice;
          }
        }
      }

      return {
        id: project.id,
        name: project.name,
        city: project.city,
        area: project.area,
        description: project.description,
        possessionDate: project.possessionDate,
        coverImage: project.coverImage,
        builder: project.builder,
        towerCount: project.towers.length,
        totalUnits,
        availableUnits,
        onHoldUnits,
        bookedUnits,
        startingPrice: minPrice,
        createdAt: project.createdAt,
      };
    });

    return NextResponse.json({ projects: formatted });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole("BUILDER", req);
    const body = await req.json();
    const data = projectSchema.parse(body);

    const project = await prisma.project.create({
      data: {
        name: data.name,
        city: data.city,
        area: data.area,
        description: data.description,
        possessionDate: new Date(data.possessionDate),
        coverImage: data.coverImage ?? null,
        builderId: session.userId,
      },
    });

    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
