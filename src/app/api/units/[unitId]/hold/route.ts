import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { holdUnitForBuyer } from "@/lib/hold-service";
import { handleApiError } from "@/lib/api-response";

interface RouteParams {
  params: Promise<{ unitId: string }>;
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await requireRole("BUYER", req);
    const { unitId } = await params;

    const result = await holdUnitForBuyer(unitId, session.userId);

    return NextResponse.json(
      {
        message: `Unit ${result.unit.unitNumber} is now on hold for you.`,
        hold: result.hold,
        unit: {
          ...result.unit,
          price: Number(result.unit.price),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
