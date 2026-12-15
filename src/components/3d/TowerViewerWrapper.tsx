"use client";

import dynamic from "next/dynamic";
import React, { Component, useCallback, useEffect, useMemo, useState } from "react";
import { MotionConfig, motion } from "framer-motion";
import {
  Building2,
  Compass,
  Layers,
  Maximize2,
  RotateCcw,
  AlertTriangle,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { InventoryGrid } from "@/components/InventoryGrid";
import { StatusBadge } from "@/components/StatusBadge";
import {
  calculatePricePerSqFt,
  formatCompactCurrency,
  formatFacing,
} from "@/lib/format";
import type { TowerSummary, UnitItem } from "@/types/inventory";

const TowerScene3D = dynamic(
  () => import("@/components/3d/TowerScene3D").then((mod) => mod.TowerScene3D),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#0A0C10] text-[#9298A5]">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-white/15 border-t-[#527BFF]" />
        <p className="mt-3 text-xs font-semibold tracking-wide text-[#F5F6F8]">
          Loading 3D Architectural Tower...
        </p>
      </div>
    ),
  }
);

interface ErrorBoundaryProps {
  fallback: React.ReactNode;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class WebGLErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function detectWebGLSupport(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") ||
          canvas.getContext("webgl") ||
          canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

interface TowerViewerWrapperProps {
  tower: TowerSummary;
  units: UnitItem[];
  selectedUnitId: string | null;
  mode?: "BUYER" | "BUILDER";
  onSelectUnit: (unit: UnitItem) => void;
}

export function TowerViewerWrapper({
  tower,
  units,
  selectedUnitId,
  mode = "BUYER",
  onSelectUnit,
}: TowerViewerWrapperProps) {
  const [selectedFloor, setSelectedFloor] = useState<number | null>(null);
  const [webglSupported, setWebglSupported] = useState(true);
  const [zoomCommand, setZoomCommand] = useState<{
    id: number;
    factor: number;
  } | null>(null);
  const [resetTrigger, setResetTrigger] = useState(0);

  useEffect(() => {
    setWebglSupported(detectWebGLSupport());
  }, []);

  useEffect(() => {
    setSelectedFloor(null);
  }, [tower.id]);

  const handleZoom = useCallback((factor: number) => {
    setZoomCommand({ id: Date.now() + Math.random(), factor });
  }, []);

  const handleResetView = useCallback(() => {
    setSelectedFloor(null);
    setResetTrigger((prev) => prev + 1);
  }, []);

  const { floorsDesc, unitsByFloor } = useMemo(() => {
    const map = new Map<number, UnitItem[]>();
    for (const unit of units) {
      const list = map.get(unit.floor) ?? [];
      list.push(unit);
      map.set(unit.floor, list);
    }

    const sortedDesc = Array.from(map.keys()).sort((a, b) => b - a);
    for (const f of sortedDesc) {
      map.get(f)!.sort((a, b) => a.unitPosition - b.unitPosition);
    }

    return { floorsDesc: sortedDesc, unitsByFloor: map };
  }, [units]);

  const selectedFloorUnits = useMemo(() => {
    if (selectedFloor === null) return [];
    return unitsByFloor.get(selectedFloor) ?? [];
  }, [selectedFloor, unitsByFloor]);

  const overviewStats = useMemo(() => {
    let available = 0;
    let onHold = 0;
    let booked = 0;
    for (const u of units) {
      if (u.status === "AVAILABLE") available += 1;
      else if (u.status === "ON_HOLD") onHold += 1;
      else booked += 1;
    }
    const totalUnits = units.length;
    const totalFloors = floorsDesc.length;
    return {
      totalFloors,
      totalUnits,
      available,
      onHold,
      booked,
      availablePct: totalUnits > 0 ? Math.round((available / totalUnits) * 100) : 0,
      onHoldPct: totalUnits > 0 ? Math.round((onHold / totalUnits) * 100) : 0,
      bookedPct: totalUnits > 0 ? Math.round((booked / totalUnits) * 100) : 0,
    };
  }, [units, floorsDesc.length]);

  if (units.length === 0) {
    return (
      <div className="rounded-[20px] border border-dashed border-white/[0.14] bg-white/[0.03] p-12 text-center">
        <Building2 className="mx-auto h-10 w-10 text-[#9298A5]" />
        <p className="mt-3 text-sm font-semibold text-[#F5F6F8]">
          No units generated for {tower.name} yet
        </p>
        <p className="mt-1 text-xs text-[#9298A5]">
          {mode === "BUILDER"
            ? "Use the Automatic Unit Generation panel above to populate floors and units."
            : "Switch to another tower above or check back soon."}
        </p>
      </div>
    );
  }

  const fallback2D = (
    <div className="space-y-3">
      <div className="flex items-center gap-2 rounded-[14px] border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs font-medium text-amber-300">
        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
        <span>
          3D WebGL view is unavailable on this device/browser. Showing the interactive 2D inventory grid instead.
        </span>
      </div>
      <InventoryGrid units={units} mode={mode} onSelectUnit={onSelectUnit} />
    </div>
  );

  if (!webglSupported) {
    return fallback2D;
  }

  return (
    <MotionConfig reducedMotion="user">
      <WebGLErrorBoundary fallback={fallback2D}>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* 3D Architectural Canvas Viewport */}
          <div className="relative isolate h-[460px] overflow-hidden rounded-[20px] border border-white/[0.09] bg-[#0A0C10] shadow-xl sm:h-[540px] lg:col-span-8 lg:h-[600px]">
            <TowerScene3D
              towerName={tower.name}
              towerCode={tower.code}
              units={units}
              selectedFloor={selectedFloor}
              selectedUnitId={selectedUnitId}
              zoomCommand={zoomCommand}
              resetTrigger={resetTrigger}
              onSelectFloor={setSelectedFloor}
              onSelectUnit={onSelectUnit}
            />

            {/* Top-Left Glass HUD */}
            <div className="pointer-events-none absolute left-4 top-4 flex flex-wrap items-center gap-2 pr-28">
              <div className="pointer-events-auto rounded-[14px] border border-white/[0.12] bg-[#0D0E11]/85 px-3.5 py-2 shadow-lg backdrop-blur-md">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#527BFF]" />
                  <span className="text-xs font-semibold text-[#F5F6F8]">
                    {tower.name}
                  </span>
                  <span className="rounded-md border border-white/[0.1] bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-[#F5F6F8]">
                    {floorsDesc.length} Floors
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] font-medium text-[#9298A5]">
                  {selectedFloor !== null
                    ? `Focused on Floor ${selectedFloor} (${selectedFloorUnits.length} units)`
                    : "Full Tower Overview · Click a floor or unit"}
                </p>
              </div>

              {selectedFloor !== null && (
                <button
                  type="button"
                  onClick={handleResetView}
                  className="pointer-events-auto inline-flex items-center gap-1.5 rounded-[12px] bg-[#527BFF] px-3 py-2 text-xs font-semibold text-white shadow-lg transition-colors hover:bg-[#4169F0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#527BFF]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Full Tower
                </button>
              )}
            </div>

            {/* Top-Right Accessible Camera Zoom Controls */}
            <div className="absolute right-4 top-4 flex items-center gap-1 rounded-[13px] border border-white/[0.12] bg-[#0D0E11]/85 p-1 shadow-lg backdrop-blur-md">
              <button
                type="button"
                onClick={() => handleZoom(0.8)}
                aria-label="Zoom in 3D tower"
                title="Zoom In"
                className="rounded-lg p-1.5 text-[#9298A5] transition-colors hover:bg-white/[0.08] hover:text-[#F5F6F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#527BFF]"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleZoom(1.25)}
                aria-label="Zoom out 3D tower"
                title="Zoom Out"
                className="rounded-lg p-1.5 text-[#9298A5] transition-colors hover:bg-white/[0.08] hover:text-[#F5F6F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#527BFF]"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleResetView}
                aria-label="Reset 3D tower camera"
                title="Reset View"
                className="rounded-lg p-1.5 text-[#9298A5] transition-colors hover:bg-white/[0.08] hover:text-[#F5F6F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#527BFF]"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            {/* Bottom-Left Compact Legend & Controls Hint */}
            <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
              <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-[13px] border border-white/[0.12] bg-[#0D0E11]/85 px-3.5 py-2 text-[11px] font-semibold text-[#F5F6F8] shadow-lg backdrop-blur-md">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                  Available
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />
                  On Hold
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-rose-600" />
                  Booked
                </span>
                {mode === "BUYER" && (
                  <span className="hidden items-center gap-1.5 sm:inline-flex">
                    <span className="h-2.5 w-2.5 rounded-sm border-2 border-[#527BFF] bg-amber-400" />
                    Your Hold
                  </span>
                )}
              </div>

              <div className="hidden rounded-[12px] border border-white/[0.1] bg-[#0D0E11]/85 px-3 py-1.5 text-[11px] font-medium text-[#9298A5] backdrop-blur-md md:block">
                Drag to rotate · Scroll or +/- to zoom · Click unit to{" "}
                {mode === "BUILDER" ? "edit" : "inspect"}
              </div>
            </div>
          </div>

          {/* Floor Explorer Panel */}
          <div className="glass-panel flex flex-col overflow-hidden lg:col-span-4 lg:h-[600px]">
            <div className="border-b border-white/[0.08] bg-[#0D0E11] px-5 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-[#527BFF]" />
                  <h3 className="text-sm font-semibold tracking-wide text-[#F5F6F8]">
                    Floor Explorer
                  </h3>
                </div>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-emerald-300">
                  {tower.availableUnits} Available
                </span>
              </div>
              <p className="mt-1 text-xs text-[#9298A5]">
                Select a floor to zoom the 3D model and inspect apartments.
              </p>
            </div>

            {/* Floor Pills Selector */}
            <div className="border-b border-white/[0.08] bg-white/[0.02] p-3">
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Floor selector">
                <button
                  type="button"
                  onClick={() => setSelectedFloor(null)}
                  className={`rounded-[9px] px-2.5 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#527BFF] ${
                    selectedFloor === null
                      ? "bg-[#527BFF] text-white shadow-sm"
                      : "border border-white/[0.09] bg-white/[0.04] text-[#9298A5] hover:bg-white/[0.08] hover:text-[#F5F6F8]"
                  }`}
                >
                  All Floors
                </button>
                {floorsDesc.map((floorNum) => {
                  const floorUnits = unitsByFloor.get(floorNum) ?? [];
                  const availCount = floorUnits.filter(
                    (u) => u.status === "AVAILABLE"
                  ).length;
                  const active = selectedFloor === floorNum;
                  return (
                    <button
                      key={floorNum}
                      type="button"
                      onClick={() => setSelectedFloor(active ? null : floorNum)}
                      className={`inline-flex items-center gap-1 rounded-[9px] px-2.5 py-1.5 text-xs font-semibold tabular-nums transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#527BFF] ${
                        active
                          ? "bg-[#527BFF] text-white shadow-sm"
                          : "border border-white/[0.09] bg-white/[0.04] text-[#9298A5] hover:border-[#527BFF]/40 hover:text-[#F5F6F8]"
                      }`}
                    >
                      <span>F{floorNum}</span>
                      <span
                        className={`rounded px-1 text-[10px] ${
                          active
                            ? "bg-white/20 text-white"
                            : availCount > 0
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-white/[0.06] text-[#9298A5]"
                        }`}
                      >
                        {availCount}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Floor Units List */}
            <div className="flex-1 overflow-y-auto p-4">
              {selectedFloor === null ? (
                <motion.div
                  key="overview"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18 }}
                  className="space-y-4"
                >
                  <div className="rounded-[14px] border border-white/[0.08] bg-white/[0.03] p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9298A5]">
                          Tower Inventory Overview
                        </p>
                        <h4 className="mt-0.5 text-sm font-semibold text-[#F5F6F8]">
                          {tower.name}
                        </h4>
                      </div>
                      <span className="rounded-lg border border-[#527BFF]/35 bg-[#527BFF]/15 px-2.5 py-1 text-xs font-semibold tabular-nums text-[#8da9ff]">
                        {overviewStats.availablePct}% Open
                      </span>
                    </div>

                    {/* Segmented Occupancy Bar */}
                    <div
                      className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-white/[0.08]"
                      aria-label="Unit status distribution"
                    >
                      <div
                        className="bg-emerald-500 transition-all"
                        style={{ width: `${overviewStats.availablePct}%` }}
                      />
                      <div
                        className="bg-amber-500 transition-all"
                        style={{ width: `${overviewStats.onHoldPct}%` }}
                      />
                      <div
                        className="bg-rose-500 transition-all"
                        style={{ width: `${overviewStats.bookedPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Key Tower Metrics */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-[13px] border border-white/[0.08] bg-white/[0.03] p-3">
                      <p className="text-[11px] font-medium text-[#9298A5]">
                        Total Floors
                      </p>
                      <p className="mt-1 text-xl font-semibold tabular-nums text-[#F5F6F8]">
                        {overviewStats.totalFloors}
                      </p>
                    </div>
                    <div className="rounded-[13px] border border-white/[0.08] bg-white/[0.03] p-3">
                      <p className="text-[11px] font-medium text-[#9298A5]">
                        Total Units
                      </p>
                      <p className="mt-1 text-xl font-semibold tabular-nums text-[#F5F6F8]">
                        {overviewStats.totalUnits}
                      </p>
                    </div>
                    <div className="rounded-[13px] border border-emerald-500/25 bg-emerald-500/[0.07] p-3">
                      <p className="text-[11px] font-semibold text-emerald-300">
                        Available Units
                      </p>
                      <p className="mt-1 text-xl font-semibold tabular-nums text-[#F5F6F8]">
                        {overviewStats.available}
                      </p>
                    </div>
                    <div className="rounded-[13px] border border-amber-500/25 bg-amber-500/[0.07] p-3">
                      <p className="text-[11px] font-semibold text-amber-300">
                        On-Hold Units
                      </p>
                      <p className="mt-1 text-xl font-semibold tabular-nums text-[#F5F6F8]">
                        {overviewStats.onHold}
                      </p>
                    </div>
                    <div className="col-span-2 flex items-center justify-between rounded-[13px] border border-rose-500/25 bg-rose-500/[0.07] px-3.5 py-3">
                      <div>
                        <p className="text-[11px] font-semibold text-rose-300">
                          Booked Units
                        </p>
                        <p className="text-[11px] text-rose-300/70">
                          Confirmed reservations in {tower.name}
                        </p>
                      </div>
                      <p className="text-xl font-semibold tabular-nums text-[#F5F6F8]">
                        {overviewStats.booked}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-[13px] border border-[#527BFF]/25 bg-[#527BFF]/[0.08] p-3 text-xs leading-relaxed text-[#9298A5]">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#527BFF]" />
                    <span>
                      Select any floor pill above or click a floor slab in the 3D tower to zoom into that level and compare residences.
                    </span>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key={`floor-${selectedFloor}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18 }}
                  className="space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[#9298A5]">
                      Floor {selectedFloor} Apartments ({selectedFloorUnits.length})
                    </h4>
                    <span className="text-xs font-semibold text-[#527BFF]">
                      Click to {mode === "BUILDER" ? "edit" : "inspect"}
                    </span>
                  </div>

                  {selectedFloorUnits.map((unit) => {
                    const pricePerSqFt = calculatePricePerSqFt(
                      unit.price,
                      unit.carpetArea
                    );
                    const isSelected = selectedUnitId === unit.id;

                    return (
                      <button
                        key={unit.id}
                        type="button"
                        onClick={() => onSelectUnit(unit)}
                        className={`w-full rounded-[14px] border p-3.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#527BFF] ${
                          isSelected
                            ? "border-[#527BFF] bg-[#527BFF]/[0.12] ring-2 ring-[#527BFF]/25"
                            : "border-white/[0.09] bg-white/[0.03] hover:border-[#527BFF]/45 hover:bg-white/[0.06]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold tabular-nums text-[#F5F6F8]">
                              {unit.unitNumber}
                            </span>
                            <span className="rounded-md border border-white/[0.1] bg-white/[0.05] px-1.5 py-0.5 text-[11px] font-semibold text-[#9298A5]">
                              {unit.bhk} BHK
                            </span>
                            {unit.isHeldByCurrentUser && (
                              <span className="rounded bg-[#527BFF] px-1.5 py-0.5 text-[10px] font-bold text-white">
                                Yours
                              </span>
                            )}
                          </div>
                          <StatusBadge status={unit.status} />
                        </div>

                        <div className="mt-2.5 flex items-center justify-between text-xs tabular-nums text-[#9298A5]">
                          <span className="inline-flex items-center gap-1">
                            <Maximize2 className="h-3 w-3 text-[#9298A5]/70" />
                            {unit.carpetArea.toLocaleString("en-IN")} sq ft
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Compass className="h-3 w-3 text-[#9298A5]/70" />
                            {formatFacing(unit.facing)}
                          </span>
                          <span className="font-semibold text-[#F5F6F8]">
                            {formatCompactCurrency(unit.price)}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] tabular-nums text-[#9298A5]/75">
                          ₹{pricePerSqFt.toLocaleString("en-IN")} / sq ft
                        </p>
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </div>
          </div>
        </div>
      </WebGLErrorBoundary>
    </MotionConfig>
  );
}
