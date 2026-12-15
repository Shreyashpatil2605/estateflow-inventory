"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Building2,
  Calendar,
  MapPin,
  AlertCircle,
  BookmarkCheck,
  Box,
  Grid3X3,
} from "lucide-react";
import { ProjectCoverImage } from "@/components/ProjectCoverImage";
import { InventoryGrid } from "@/components/InventoryGrid";
import { InventoryLegend } from "@/components/StatusBadge";
import { UnitDetailsModal } from "@/components/UnitDetailsModal";
import { TowerViewerWrapper } from "@/components/3d/TowerViewerWrapper";
import { formatCompactCurrency, formatDate } from "@/lib/format";
import type { TowerSummary, UnitItem } from "@/types/inventory";

interface BuyerProjectResponse {
  id: string;
  name: string;
  city: string;
  area: string;
  description: string;
  possessionDate: string;
  coverImage: string | null;
  builder: { id: string; name: string };
  towers: TowerSummary[];
}

export default function BuyerProjectDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const projectId = params.id;

  const [project, setProject] = useState<BuyerProjectResponse | null>(null);
  const [selectedTowerId, setSelectedTowerId] = useState<string>("");
  const [units, setUnits] = useState<UnitItem[]>([]);
  const [activeHoldsCount, setActiveHoldsCount] = useState<number>(0);
  const [maxHolds, setMaxHolds] = useState<number>(2);
  const [selectedUnit, setSelectedUnit] = useState<UnitItem | null>(null);
  const [viewMode, setViewMode] = useState<"3D" | "2D">("3D");

  const [loadingProject, setLoadingProject] = useState(true);
  const [loadingUnits, setLoadingUnits] = useState(true);
  const [isRefreshingUnits, setIsRefreshingUnits] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMyHoldsCount = useCallback(async () => {
    try {
      const res = await fetch("/api/my-holds");
      if (res.ok) {
        const json = await res.json();
        const count = json.activeCount ?? 0;
        setActiveHoldsCount(count);
        setMaxHolds(json.maxAllowed ?? 2);
        window.dispatchEvent(
          new CustomEvent("estateflow:holds-updated", { detail: count })
        );
      }
    } catch {
      // ignore non-critical count error
    }
  }, []);

  const loadProject = useCallback(
    async (showSpinner = true) => {
      if (showSpinner) setLoadingProject(true);
      setError(null);
      try {
        const res = await fetch(`/api/projects/${projectId}`);
        const json = await res.json();
        if (!res.ok) {
          setError(json.error || "Failed to load project details.");
          return;
        }
        setProject(json.project);
        if (json.project.towers.length > 0) {
          setSelectedTowerId((prev) =>
            prev && json.project.towers.some((t: TowerSummary) => t.id === prev)
              ? prev
              : json.project.towers[0].id
          );
        }
      } catch {
        setError("Network error while loading project.");
      } finally {
        if (showSpinner) setLoadingProject(false);
      }
    },
    [projectId]
  );

  const loadInventory = useCallback(
    async (towerId: string, showSpinner = false) => {
      if (!towerId) return;
      if (showSpinner) {
        setLoadingUnits(true);
      } else {
        setIsRefreshingUnits(true);
      }
      try {
        const res = await fetch(`/api/towers/${towerId}/inventory`);
        const json = await res.json();
        if (res.ok) {
          setUnits(json.units);
        }
      } finally {
        setLoadingUnits(false);
        setIsRefreshingUnits(false);
      }
    },
    []
  );

  useEffect(() => {
    void Promise.all([loadProject(), loadMyHoldsCount()]);
  }, [loadProject, loadMyHoldsCount]);

  useEffect(() => {
    if (selectedTowerId) {
      void loadInventory(selectedTowerId, units.length === 0);
    }
    // Only check initial empty-state spinner when selectedTowerId changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTowerId, loadInventory]);

  if (loadingProject) {
    return (
      <div className="space-y-6">
        <div className="h-48 animate-pulse rounded-[20px] border border-white/[0.08] bg-white/[0.04]" />
        <div className="h-[520px] animate-pulse rounded-[20px] border border-white/[0.08] bg-white/[0.04]" />
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="space-y-4">
        <Link
          href="/buyer"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9298A5] hover:text-[#F5F6F8]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects
        </Link>
        <div className="flex items-start gap-2 rounded-[14px] border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error || "Project not found."}</span>
        </div>
      </div>
    );
  }

  const activeTower =
    project.towers.find((t) => t.id === selectedTowerId) ?? null;

  const totalAvailable = project.towers.reduce(
    (sum, t) => sum + t.availableUnits,
    0
  );

  const startingPrice = project.towers.reduce<number | null>((min, t) => {
    if (t.startingPrice == null) return min;
    return min === null || t.startingPrice < min ? t.startingPrice : min;
  }, null);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/buyer"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9298A5] transition-colors hover:text-[#F5F6F8]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to All Projects
        </Link>

        <Link
          href="/buyer/my-holds"
          className="inline-flex items-center gap-2 rounded-[12px] border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-300 transition-colors hover:bg-amber-500/20"
        >
          <BookmarkCheck className="h-4 w-4 text-amber-400" />
          My Active Holds: {activeHoldsCount} / {maxHolds}
        </Link>
      </div>

      {/* Project Hero Banner */}
      <div className="glass-panel overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-3">
          <div className="relative h-56 bg-[#0D0E11] lg:h-auto">
            <ProjectCoverImage
              src={project.coverImage}
              alt={project.name}
              className="h-full w-full object-cover opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#121419] via-transparent to-transparent lg:bg-gradient-to-r" />
          </div>

          <div className="flex flex-col justify-between p-6 lg:col-span-2">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-[26px] font-semibold tracking-tight text-[#F5F6F8]">
                  {project.name}
                </h1>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/12 px-3 py-1 text-xs font-semibold text-emerald-300">
                  {totalAvailable} Units Available
                </span>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-4 text-xs font-medium text-[#9298A5]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[#527BFF]" />
                  {project.area}, {project.city}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-[#9298A5]/70" />
                  Possession: {formatDate(project.possessionDate)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="h-4 w-4 text-[#9298A5]/70" />
                  By {project.builder.name}
                </span>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#9298A5]">
                {project.description}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-6 border-t border-white/[0.08] pt-4">
              <div>
                <span className="block text-[11px] font-medium uppercase tracking-wider text-[#9298A5]">
                  Starting From
                </span>
                <span className="text-lg font-semibold tabular-nums text-[#F5F6F8]">
                  {startingPrice !== null
                    ? formatCompactCurrency(startingPrice)
                    : "On Request"}
                </span>
              </div>
              <div>
                <span className="block text-[11px] font-medium uppercase tracking-wider text-[#9298A5]">
                  Towers
                </span>
                <span className="text-lg font-semibold tabular-nums text-[#F5F6F8]">
                  {project.towers.length}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tower Selector & View Mode Toggle */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-[#9298A5]">
            Select Tower:
          </span>
          {project.towers.map((tower) => {
            const active = tower.id === selectedTowerId;
            return (
              <button
                key={tower.id}
                type="button"
                onClick={() => {
                  setSelectedUnit(null);
                  setSelectedTowerId(tower.id);
                }}
                className={`inline-flex items-center gap-2 rounded-[12px] border px-4 py-2 text-sm font-semibold transition-all ${
                  active
                    ? "border-[#527BFF] bg-[#527BFF]/15 text-[#F5F6F8] shadow-sm"
                    : "border-white/[0.1] bg-[#121419] text-[#9298A5] hover:border-white/[0.2] hover:text-[#F5F6F8]"
                }`}
              >
                <span>{tower.name}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                    active
                      ? "bg-[#527BFF] text-white"
                      : "bg-emerald-500/15 text-emerald-300"
                  }`}
                >
                  {tower.availableUnits} avail
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-[13px] border border-white/[0.1] bg-[#121419] p-1">
            <button
              type="button"
              onClick={() => setViewMode("3D")}
              className={`inline-flex items-center gap-1.5 rounded-[10px] px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === "3D"
                  ? "bg-[#527BFF] text-white"
                  : "text-[#9298A5] hover:bg-white/[0.06] hover:text-[#F5F6F8]"
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              3D Building
            </button>
            <button
              type="button"
              onClick={() => setViewMode("2D")}
              className={`inline-flex items-center gap-1.5 rounded-[10px] px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === "2D"
                  ? "bg-[#527BFF] text-white"
                  : "text-[#9298A5] hover:bg-white/[0.06] hover:text-[#F5F6F8]"
              }`}
            >
              <Grid3X3 className="h-3.5 w-3.5" />
              2D Grid
            </button>
          </div>
        </div>
      </div>

      {/* Interactive 3D Building Visualization or 2D Inventory Grid */}
      {activeTower && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[19px] font-semibold text-[#F5F6F8]">
                {activeTower.name} —{" "}
                {viewMode === "3D"
                  ? "Interactive 3D Building & Floor Explorer"
                  : "Live Floor × Unit Matrix"}
              </h2>
              <p className="text-xs text-[#9298A5]">
                {isRefreshingUnits
                  ? "Syncing latest inventory..."
                  : viewMode === "3D"
                  ? "Rotate, zoom, select floors, or click any apartment to view pricing and place a hold."
                  : "Click any unit to inspect floor plan metrics and pricing."}
              </p>
            </div>
            {viewMode === "2D" && <InventoryLegend showYourHold />}
          </div>

          {loadingUnits ? (
            <div className="h-[540px] animate-pulse rounded-[20px] border border-white/[0.08] bg-white/[0.04]" />
          ) : viewMode === "3D" ? (
            <TowerViewerWrapper
              tower={activeTower}
              units={units}
              selectedUnitId={selectedUnit?.id ?? null}
              onSelectUnit={setSelectedUnit}
            />
          ) : (
            <InventoryGrid
              units={units}
              mode="BUYER"
              onSelectUnit={setSelectedUnit}
            />
          )}
        </div>
      )}

      {/* Unit Details Modal */}
      <UnitDetailsModal
        unit={selectedUnit}
        towerName={activeTower?.name ?? ""}
        projectName={project.name}
        mode="BUYER"
        activeHoldsCount={activeHoldsCount}
        maxHolds={maxHolds}
        onClose={() => setSelectedUnit(null)}
        onUpdated={async () => {
          await Promise.all([
            loadProject(false),
            loadInventory(selectedTowerId, false),
            loadMyHoldsCount(),
          ]);
          setSelectedUnit(null);
          router.refresh();
        }}
      />
    </div>
  );
}
