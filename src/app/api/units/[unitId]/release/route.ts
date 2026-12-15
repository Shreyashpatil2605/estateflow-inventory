import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { releaseUnitHoldForBuyer } from "@/lib/hold-service";
import { handleApiError } from "@/lib/api-response";

interface RouteParams {
  params: Promise<{ unitId: string }>;
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await requireRole("BUYER", req);
    const { unitId } = await params;

    const result = await releaseUnitHoldForBuyer(unitId, session.userId);

    return NextResponse.json({
      message: `Hold on unit ${result.unit.unitNumber} has been released.`,
      hold: result.hold,
      unit: {
        ...result.unit,
        price: Number(result.unit.price),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
