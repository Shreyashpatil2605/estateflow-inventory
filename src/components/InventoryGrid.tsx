"use client";

import { useMemo, useState } from "react";
import { ArrowUpDown } from "lucide-react";
import { STATUS_META } from "@/components/StatusBadge";
import { formatCompactCurrency } from "@/lib/format";
import type { UnitItem, UnitStatus } from "@/types/inventory";

interface InventoryGridProps {
  units: UnitItem[];
  onSelectUnit: (unit: UnitItem) => void;
  mode: "BUILDER" | "BUYER";
}

export function InventoryGrid({
  units,
  onSelectUnit,
  mode,
}: InventoryGridProps) {
  const [statusFilter, setStatusFilter] = useState<UnitStatus | "ALL">("ALL");
  const [bhkFilter, setBhkFilter] = useState<number | "ALL">("ALL");
  const [reverseFloors, setReverseFloors] = useState(false);

  const { floors, maxPositions, unitMap } = useMemo(() => {
    const floorSet = new Set<number>();
    let maxPos = 0;
    const map = new Map<string, UnitItem>();

    for (const unit of units) {
      floorSet.add(unit.floor);
      if (unit.unitPosition > maxPos) {
        maxPos = unit.unitPosition;
      }
      map.set(`${unit.floor}:${unit.unitPosition}`, unit);
    }

    const sortedFloors = Array.from(floorSet).sort((a, b) =>
      reverseFloors ? b - a : a - b
    );

    return {
      floors: sortedFloors,
      maxPositions: maxPos,
      unitMap: map,
    };
  }, [units, reverseFloors]);

  const positions = useMemo(
    () => Array.from({ length: maxPositions }, (_, idx) => idx + 1),
    [maxPositions]
  );

  if (units.length === 0) {
    return (
      <div className="rounded-[18px] border border-dashed border-white/[0.14] bg-white/[0.03] p-10 text-center">
        <p className="text-sm font-medium text-[#F5F6F8]">
          No units generated for this tower yet.
        </p>
        <p className="mt-1 text-xs text-[#9298A5]">
          {mode === "BUILDER"
            ? "Use the Automatic Unit Generation panel above to populate floors and units."
            : "Check back soon or select another tower."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Filter & Order Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-white/[0.09] bg-white/[0.045] px-4 py-3 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#9298A5]">Status:</span>
          {(["ALL", "AVAILABLE", "ON_HOLD", "BOOKED"] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-[10px] px-2.5 py-1 text-xs font-medium transition-colors ${
                statusFilter === status
                  ? "bg-[#527BFF] text-white shadow-sm"
                  : "border border-white/[0.08] bg-white/[0.04] text-[#9298A5] hover:bg-white/[0.08] hover:text-[#F5F6F8]"
              }`}
            >
              {status === "ALL"
                ? "All"
                : status === "AVAILABLE"
                ? "Available"
                : status === "ON_HOLD"
                ? "On Hold"
                : "Booked"}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#9298A5]">BHK:</span>
          {(["ALL", 1, 2, 3] as const).map((bhk) => (
            <button
              key={bhk}
              type="button"
              onClick={() => setBhkFilter(bhk)}
              className={`rounded-[10px] px-2.5 py-1 text-xs font-medium transition-colors ${
                bhkFilter === bhk
                  ? "bg-[#527BFF] text-white shadow-sm"
                  : "border border-white/[0.08] bg-white/[0.04] text-[#9298A5] hover:bg-white/[0.08] hover:text-[#F5F6F8]"
              }`}
            >
              {bhk === "ALL" ? "All" : `${bhk} BHK`}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setReverseFloors((prev) => !prev)}
            className="ml-1 inline-flex items-center gap-1.5 rounded-[10px] border border-white/[0.1] bg-[#121419] px-2.5 py-1 text-xs font-medium text-[#F5F6F8] transition-colors hover:border-white/[0.2] hover:bg-white/[0.06]"
          >
            <ArrowUpDown className="h-3.5 w-3.5 text-[#9298A5]" />
            {reverseFloors ? "Top Floor First" : "Floor 1 First"}
          </button>
        </div>
      </div>

      {/* Floor x Unit Matrix */}
      <div className="overflow-x-auto rounded-[18px] border border-white/[0.09] bg-[#121419]/90 backdrop-blur-md">
        <table className="min-w-full border-collapse">
          <thead>
            <tr className="border-b border-white/[0.08] bg-[#0D0E11]">
              <th className="sticky left-0 z-10 w-28 border-r border-white/[0.08] bg-[#0D0E11] px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#9298A5]">
                Floor
              </th>
              {positions.map((pos) => (
                <th
                  key={pos}
                  className="min-w-[138px] px-3 py-3 text-center text-xs font-semibold uppercase tracking-wider text-[#9298A5]"
                >
                  Unit {pos}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {floors.map((floor) => (
              <tr key={floor} className="hover:bg-white/[0.02]">
                <td className="sticky left-0 z-10 border-r border-white/[0.08] bg-[#121419] px-4 py-3 text-xs font-semibold text-[#F5F6F8]">
                  Floor {floor}
                </td>
                {positions.map((pos) => {
                  const unit = unitMap.get(`${floor}:${pos}`);
                  if (!unit) {
                    return (
                      <td key={pos} className="p-2 text-center">
                        <div className="rounded-[11px] border border-dashed border-white/[0.08] bg-white/[0.02] py-4 text-xs text-[#9298A5]/50">
                          —
                        </div>
                      </td>
                    );
                  }

                  const matchesFilter =
                    (statusFilter === "ALL" || unit.status === statusFilter) &&
                    (bhkFilter === "ALL" || unit.bhk === bhkFilter);

                  const meta = STATUS_META[unit.status];

                  return (
                    <td key={unit.id} className="p-2">
                      <button
                        type="button"
                        onClick={() => onSelectUnit(unit)}
                        className={`group relative flex w-full flex-col items-start rounded-[12px] border px-3 py-2.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#527BFF] ${
                          meta.cellClass
                        } ${
                          unit.isHeldByCurrentUser
                            ? "ring-2 ring-[#527BFF] ring-offset-1 ring-offset-[#121419]"
                            : ""
                        } ${matchesFilter ? "opacity-100" : "opacity-25"}`}
                      >
                        <div className="flex w-full items-center justify-between gap-1">
                          <span className="text-sm font-bold tracking-tight">
                            {unit.unitNumber}
                          </span>
                          {unit.isHeldByCurrentUser && (
                            <span className="rounded bg-[#527BFF] px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                              Yours
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex w-full items-center justify-between text-[11px] font-medium text-[#9298A5] group-hover:text-[#F5F6F8]/90">
                          <span>{unit.bhk} BHK</span>
                          <span className="tabular-nums text-[#F5F6F8]">
                            {formatCompactCurrency(unit.price)}
                          </span>
                        </div>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
