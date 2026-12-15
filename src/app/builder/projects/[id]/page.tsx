"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Building2,
  Calendar,
  MapPin,
  Plus,
  Pencil,
  Trash2,
  Wand2,
  AlertCircle,
  CheckCircle2,
  Box,
  Grid3X3,
  Table2,
} from "lucide-react";
import { InventoryGrid } from "@/components/InventoryGrid";
import { InventoryLegend, StatusBadge } from "@/components/StatusBadge";
import { UnitDetailsModal } from "@/components/UnitDetailsModal";
import { ProjectCoverImage } from "@/components/ProjectCoverImage";
import { ProjectFormModal } from "@/components/ProjectFormModal";
import { TowerViewerWrapper } from "@/components/3d/TowerViewerWrapper";
import {
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  formatFacing,
  formatUnitNumber,
} from "@/lib/format";
import type { Facing, TowerSummary, UnitItem } from "@/types/inventory";

interface ProjectDetailResponse {
  id: string;
  name: string;
  city: string;
  area: string;
  description: string;
  possessionDate: string;
  coverImage: string | null;
  towers: TowerSummary[];
}

export default function BuilderProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const projectId = params.id;

  const [project, setProject] = useState<ProjectDetailResponse | null>(null);
  const [selectedTowerId, setSelectedTowerId] = useState<string>("");
  const [units, setUnits] = useState<UnitItem[]>([]);
  const [loadingProject, setLoadingProject] = useState(true);
  const [loadingUnits, setLoadingUnits] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [viewMode, setViewMode] = useState<"3D" | "GRID" | "TABLE">("GRID");
  const [selectedUnit, setSelectedUnit] = useState<UnitItem | null>(null);
  const [editProjectOpen, setEditProjectOpen] = useState(false);

  // Tower creation / edit state
  const [towerModalOpen, setTowerModalOpen] = useState(false);
  const [editingTower, setEditingTower] = useState<TowerSummary | null>(null);
  const [towerName, setTowerName] = useState("");
  const [towerCode, setTowerCode] = useState("");
  const [savingTower, setSavingTower] = useState(false);

  // Unit generator form state
  const [genTowerId, setGenTowerId] = useState("");
  const [floors, setFloors] = useState("5");
  const [unitsPerFloor, setUnitsPerFloor] = useState("4");
  const [defaultBhk, setDefaultBhk] = useState("2");
  const [defaultCarpetArea, setDefaultCarpetArea] = useState("960");
  const [defaultPrice, setDefaultPrice] = useState("8500000");
  const [defaultFacing, setDefaultFacing] = useState<Facing>("EAST");
  const [generating, setGenerating] = useState(false);

  const loadProject = useCallback(
    async (showSpinner = true) => {
      if (showSpinner) setLoadingProject(true);
      setError(null);
      try {
        const res = await fetch(`/api/projects/${projectId}`);
        const json = await res.json();
        if (!res.ok) {
          setError(json.error || "Failed to load project.");
          return;
        }
        setProject(json.project);
        if (json.project.towers.length > 0) {
          setSelectedTowerId((prev) =>
            prev && json.project.towers.some((t: TowerSummary) => t.id === prev)
              ? prev
              : json.project.towers[0].id
          );
          setGenTowerId((prev) =>
            prev && json.project.towers.some((t: TowerSummary) => t.id === prev)
              ? prev
              : json.project.towers[0].id
          );
        } else {
          setSelectedTowerId("");
          setGenTowerId("");
          setUnits([]);
        }
      } catch {
        setError("Network error while loading project.");
      } finally {
        if (showSpinner) setLoadingProject(false);
      }
    },
    [projectId]
  );

  const loadTowerInventory = useCallback(
    async (towerId: string, showSpinner = false) => {
      if (!towerId) {
        setUnits([]);
        setLoadingUnits(false);
        return;
      }
      if (showSpinner) setLoadingUnits(true);
      try {
        const res = await fetch(`/api/towers/${towerId}/inventory`);
        const json = await res.json();
        if (res.ok) {
          setUnits(json.units);
        }
      } finally {
        setLoadingUnits(false);
      }
    },
    []
  );

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  useEffect(() => {
    if (selectedTowerId) {
      void loadTowerInventory(selectedTowerId, units.length === 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTowerId, loadTowerInventory]);

  const activeTower =
    project?.towers.find((t) => t.id === selectedTowerId) ?? null;
  const generatorTower =
    project?.towers.find((t) => t.id === genTowerId) ?? activeTower;

  async function handleSaveTower(e: React.FormEvent) {
    e.preventDefault();
    setSavingTower(true);
    setBanner(null);
    try {
      const url = editingTower
        ? `/api/towers/${editingTower.id}`
        : `/api/projects/${projectId}/towers`;
      const method = editingTower ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: towerName, code: towerCode }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBanner({ type: "error", text: json.error || "Failed to save tower." });
        return;
      }

      setTowerModalOpen(false);
      setBanner({
        type: "success",
        text: editingTower
          ? `Tower "${json.tower.name}" updated.`
          : `Tower "${json.tower.name}" added.`,
      });
      await loadProject(false);
      if (!editingTower && json.tower?.id) {
        setSelectedTowerId(json.tower.id);
        setGenTowerId(json.tower.id);
      }
    } catch {
      setBanner({ type: "error", text: "Network error while saving tower." });
    } finally {
      setSavingTower(false);
    }
  }

  async function handleDeleteTower(tower: TowerSummary) {
    if (
      !window.confirm(
        `Delete ${tower.name}? Only towers without booked or held units can be deleted.`
      )
    ) {
      return;
    }
    setBanner(null);
    try {
      const res = await fetch(`/api/towers/${tower.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        setBanner({ type: "error", text: json.error || "Cannot delete tower." });
        return;
      }
      setBanner({ type: "success", text: `${tower.name} deleted.` });
      await loadProject(false);
    } catch {
      setBanner({ type: "error", text: "Network error while deleting tower." });
    }
  }

  async function handleGenerateUnits(e: React.FormEvent) {
    e.preventDefault();
    if (!genTowerId) return;
    setGenerating(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/towers/${genTowerId}/generate-units`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          floors: Number(floors),
          unitsPerFloor: Number(unitsPerFloor),
          defaultBhk: Number(defaultBhk),
          defaultCarpetArea: Number(defaultCarpetArea),
          defaultPrice: Number(defaultPrice),
          defaultFacing,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBanner({
          type: "error",
          text: json.error || "Failed to generate units.",
        });
        return;
      }
      setBanner({
        type: "success",
        text: `Generated ${json.createdCount} new unit(s)${
          json.skippedCount > 0
            ? ` (${json.skippedCount} existing unit(s) preserved without duplicates)`
            : ""
        }.`,
      });
      if (genTowerId !== selectedTowerId) {
        setSelectedTowerId(genTowerId);
        await loadProject(false);
      } else {
        await Promise.all([
          loadProject(false),
          loadTowerInventory(genTowerId, false),
        ]);
      }
    } catch {
      setBanner({ type: "error", text: "Network error while generating units." });
    } finally {
      setGenerating(false);
    }
  }

  if (loadingProject) {
    return (
      <div className="space-y-6">
        <div className="h-44 animate-pulse rounded-[20px] border border-white/[0.08] bg-white/[0.04]" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-[18px] border border-white/[0.08] bg-white/[0.04]"
            />
          ))}
        </div>
        <div className="h-96 animate-pulse rounded-[20px] border border-white/[0.08] bg-white/[0.04]" />
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="space-y-4">
        <Link
          href="/builder"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9298A5] hover:text-[#F5F6F8]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Builder Dashboard
        </Link>
        <div className="rounded-[14px] border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-300">
          {error || "Project not found."}
        </div>
      </div>
    );
  }

  const previewCode = generatorTower?.code || "A";
  const parsedFloors = Math.max(1, Number(floors) || 1);
  const parsedPerFloor = Math.max(1, Number(unitsPerFloor) || 1);

  const projectTotalUnits = project.towers.reduce((sum, t) => sum + t.totalUnits, 0);
  const projectAvailableUnits = project.towers.reduce((sum, t) => sum + t.availableUnits, 0);
  const projectOnHoldUnits = project.towers.reduce((sum, t) => sum + t.onHoldUnits, 0);
  const projectBookedUnits = project.towers.reduce((sum, t) => sum + t.bookedUnits, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/builder"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9298A5] transition-colors hover:text-[#F5F6F8]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects
        </Link>
      </div>

      {/* Project Header Hero */}
      <div className="glass-panel overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="relative h-48 bg-[#0D0E11] lg:col-span-4 lg:h-auto">
            <ProjectCoverImage
              src={project.coverImage}
              alt={project.name}
              className="h-full w-full object-cover opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#121419] via-[#121419]/20 to-transparent lg:bg-gradient-to-r" />
          </div>

          <div className="flex flex-col justify-between gap-5 p-6 lg:col-span-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    Active Development
                  </span>
                  <span className="rounded-full border border-white/[0.1] bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-medium text-[#9298A5]">
                    {project.towers.length} Tower{project.towers.length === 1 ? "" : "s"}
                  </span>
                </div>
                <h1 className="text-[28px] font-semibold tracking-tight text-[#F5F6F8]">
                  {project.name}
                </h1>
                <div className="flex flex-wrap items-center gap-4 text-xs text-[#9298A5]">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#527BFF]" />
                    {project.area}, {project.city}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#9298A5]/70" />
                    Possession: {formatDate(project.possessionDate)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditProjectOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-[12px] border border-white/[0.12] bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-[#F5F6F8] transition-colors hover:border-white/[0.22] hover:bg-white/[0.08]"
                >
                  <Pencil className="h-3.5 w-3.5 text-[#9298A5]" />
                  Edit Project
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingTower(null);
                    setTowerName("");
                    setTowerCode("");
                    setTowerModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#527BFF] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4169F0]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Tower
                </button>
              </div>
            </div>

            <p className="max-w-3xl text-sm leading-relaxed text-[#9298A5]">
              {project.description}
            </p>
          </div>
        </div>
      </div>

      {/* Four Inventory Overview KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="glass-card p-5 transition-colors hover:border-white/[0.16]">
          <p className="text-xs font-medium text-[#9298A5]">Total Units</p>
          <p className="mt-2 text-[30px] font-semibold leading-none tabular-nums text-[#F5F6F8]">
            {projectTotalUnits}
          </p>
          <p className="mt-2 text-[11px] text-[#9298A5]/80">
            Across {project.towers.length} configured tower{project.towers.length === 1 ? "" : "s"}
          </p>
        </div>

        <div className="rounded-[18px] border border-emerald-500/25 bg-emerald-500/[0.07] p-5 backdrop-blur-md transition-colors hover:border-emerald-400/40">
          <p className="text-xs font-medium text-emerald-300">Available Units</p>
          <p className="mt-2 text-[30px] font-semibold leading-none tabular-nums text-[#F5F6F8]">
            {projectAvailableUnits}
          </p>
          <p className="mt-2 text-[11px] text-emerald-300/75">
            Ready for immediate buyer hold
          </p>
        </div>

        <div className="rounded-[18px] border border-amber-500/25 bg-amber-500/[0.07] p-5 backdrop-blur-md transition-colors hover:border-amber-400/40">
          <p className="text-xs font-medium text-amber-300">On-Hold Units</p>
          <p className="mt-2 text-[30px] font-semibold leading-none tabular-nums text-[#F5F6F8]">
            {projectOnHoldUnits}
          </p>
          <p className="mt-2 text-[11px] text-amber-300/75">
            Active buyer reservations
          </p>
        </div>

        <div className="rounded-[18px] border border-rose-500/25 bg-rose-500/[0.07] p-5 backdrop-blur-md transition-colors hover:border-rose-400/40">
          <p className="text-xs font-medium text-rose-300">Booked Units</p>
          <p className="mt-2 text-[30px] font-semibold leading-none tabular-nums text-[#F5F6F8]">
            {projectBookedUnits}
          </p>
          <p className="mt-2 text-[11px] text-rose-300/75">
            Confirmed allocations
          </p>
        </div>
      </div>

      {banner && (
        <div
          className={`flex items-start justify-between gap-3 rounded-[14px] border p-4 text-sm ${
            banner.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              : "border-rose-500/30 bg-rose-500/10 text-rose-300"
          }`}
        >
          <div className="flex items-start gap-2">
            {banner.type === "success" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>{banner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-xs font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Towers List & Automatic Unit Generation */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Tower Management Panel */}
        <div className="glass-panel p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[18px] font-semibold text-[#F5F6F8]">
                Towers ({project.towers.length})
              </h2>
              <p className="mt-0.5 text-xs text-[#9298A5]">
                Select a tower to inspect or edit its units.
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {project.towers.length === 0 ? (
              <p className="rounded-[14px] border border-dashed border-white/[0.12] p-6 text-center text-xs text-[#9298A5]">
                No towers added yet. Click &quot;Add Tower&quot; above.
              </p>
            ) : (
              project.towers.map((tower) => {
                const isSelected = tower.id === selectedTowerId;
                const availPct =
                  tower.totalUnits > 0
                    ? Math.round((tower.availableUnits / tower.totalUnits) * 100)
                    : 0;
                const holdPct =
                  tower.totalUnits > 0
                    ? Math.round((tower.onHoldUnits / tower.totalUnits) * 100)
                    : 0;
                const bookedPct =
                  tower.totalUnits > 0
                    ? Math.round((tower.bookedUnits / tower.totalUnits) * 100)
                    : 0;

                return (
                  <div
                    key={tower.id}
                    className={`rounded-[16px] border p-4 transition-all ${
                      isSelected
                        ? "border-[#527BFF]/70 bg-[#527BFF]/[0.08]"
                        : "border-white/[0.08] bg-white/[0.03] hover:border-white/[0.18]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTowerId(tower.id);
                          setGenTowerId(tower.id);
                        }}
                        className="flex-1 text-left"
                      >
                        <div className="flex items-center gap-2">
                          <Building2 className="h-4 w-4 text-[#527BFF]" />
                          <span className="text-sm font-semibold text-[#F5F6F8]">
                            {tower.name}
                          </span>
                          <span className="rounded border border-white/[0.12] bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#9298A5]">
                            {tower.code}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs tabular-nums text-[#9298A5]">
                          {tower.totalFloors} floors · {tower.totalUnits} units
                        </p>
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTowerId(tower.id);
                            setGenTowerId(tower.id);
                          }}
                          className="rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-[#F5F6F8] hover:border-[#527BFF]/50 hover:bg-[#527BFF]/15"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTower(tower);
                            setTowerName(tower.name);
                            setTowerCode(tower.code);
                            setTowerModalOpen(true);
                          }}
                          className="rounded-lg p-1.5 text-[#9298A5] hover:bg-white/[0.08] hover:text-white"
                          title="Edit tower"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTower(tower)}
                          className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15"
                          title="Delete tower"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-[11px] tabular-nums">
                      <span className="text-emerald-400">{tower.availableUnits} Avail</span>
                      <span className="text-amber-400">{tower.onHoldUnits} Hold</span>
                      <span className="text-rose-400">{tower.bookedUnits} Booked</span>
                    </div>

                    <div className="mt-1.5 flex h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                      <div className="bg-emerald-500" style={{ width: `${availPct}%` }} />
                      <div className="bg-amber-500" style={{ width: `${holdPct}%` }} />
                      <div className="bg-rose-500" style={{ width: `${bookedPct}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Automatic Unit Generation Panel */}
        <div id="unit-generator" className="glass-panel p-5 lg:col-span-7">
          <div className="flex items-center gap-2">
            <Wand2 className="h-5 w-5 text-[#527BFF]" />
            <h2 className="text-[18px] font-semibold text-[#F5F6F8]">
              Automatic Unit Generation
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[#9298A5]">
            Generate floor-wise units consistently without duplicating existing unit numbers.
          </p>

          {project.towers.length === 0 ? (
            <div className="mt-4 rounded-[14px] border border-dashed border-white/[0.12] p-8 text-center text-xs text-[#9298A5]">
              Add a tower first to generate units.
            </div>
          ) : (
            <form onSubmit={handleGenerateUnits} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#9298A5]">
                    Target Tower
                  </label>
                  <select
                    value={genTowerId}
                    onChange={(e) => setGenTowerId(e.target.value)}
                    className="glass-input"
                  >
                    {project.towers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#9298A5]">
                    Number of Floors
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    required
                    value={floors}
                    onChange={(e) => setFloors(e.target.value)}
                    className="glass-input"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#9298A5]">
                    Units per Floor
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    required
                    value={unitsPerFloor}
                    onChange={(e) => setUnitsPerFloor(e.target.value)}
                    className="glass-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#9298A5]">
                    Default BHK
                  </label>
                  <select
                    value={defaultBhk}
                    onChange={(e) => setDefaultBhk(e.target.value)}
                    className="glass-input"
                  >
                    <option value="1">1 BHK</option>
                    <option value="2">2 BHK</option>
                    <option value="3">3 BHK</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#9298A5]">
                    Carpet Area (sq ft)
                  </label>
                  <input
                    type="number"
                    min="100"
                    required
                    value={defaultCarpetArea}
                    onChange={(e) => setDefaultCarpetArea(e.target.value)}
                    className="glass-input"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#9298A5]">
                    Default Price (INR)
                  </label>
                  <input
                    type="number"
                    min="100000"
                    step="10000"
                    required
                    value={defaultPrice}
                    onChange={(e) => setDefaultPrice(e.target.value)}
                    className="glass-input"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#9298A5]">
                    Default Facing
                  </label>
                  <select
                    value={defaultFacing}
                    onChange={(e) => setDefaultFacing(e.target.value as Facing)}
                    className="glass-input"
                  >
                    <option value="EAST">East</option>
                    <option value="NORTH">North</option>
                    <option value="NORTH_EAST">North-East</option>
                    <option value="WEST">West</option>
                    <option value="SOUTH">South</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-3 rounded-[14px] border border-white/[0.08] bg-white/[0.03] p-4 sm:flex-row sm:items-center">
                <div className="text-xs text-[#9298A5]">
                  <span className="font-semibold text-[#F5F6F8]">
                    Numbering Preview:
                  </span>{" "}
                  <span className="font-mono text-[#8da9ff]">
                    {formatUnitNumber(previewCode, 1, 1)},{" "}
                    {formatUnitNumber(previewCode, 1, 2)} …{" "}
                    {formatUnitNumber(previewCode, parsedFloors, parsedPerFloor)}
                  </span>{" "}
                  <span className="text-[#9298A5]/70">
                    ({parsedFloors * parsedPerFloor} units total)
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={generating}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-[12px] bg-[#527BFF] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_20px_rgba(82,123,255,0.2)] transition-all hover:bg-[#4169F0] disabled:opacity-50"
                >
                  <Wand2 className="h-4 w-4" />
                  {generating ? "Generating..." : "Generate Units"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Tower Inventory Section */}
      {activeTower && (
        <section id="inventory" className="space-y-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-[19px] font-semibold text-[#F5F6F8]">
                {activeTower.name} Unit Inventory
              </h2>
              <p className="text-xs text-[#9298A5]">
                Click any unit to update BHK, carpet area, price, facing, or booking status.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {viewMode !== "3D" && <InventoryLegend />}
              <div className="inline-flex rounded-[13px] border border-white/[0.1] bg-[#121419] p-1">
                <button
                  type="button"
                  onClick={() => setViewMode("3D")}
                  className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-xs font-semibold transition-colors ${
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
                  onClick={() => setViewMode("GRID")}
                  className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                    viewMode === "GRID"
                      ? "bg-white/[0.12] text-[#F5F6F8]"
                      : "text-[#9298A5] hover:bg-white/[0.06] hover:text-[#F5F6F8]"
                  }`}
                >
                  <Grid3X3 className="h-3.5 w-3.5" />
                  Grid
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("TABLE")}
                  className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                    viewMode === "TABLE"
                      ? "bg-white/[0.12] text-[#F5F6F8]"
                      : "text-[#9298A5] hover:bg-white/[0.06] hover:text-[#F5F6F8]"
                  }`}
                >
                  <Table2 className="h-3.5 w-3.5" />
                  Table
                </button>
              </div>
            </div>
          </div>

          {loadingUnits ? (
            <div className="h-72 animate-pulse rounded-[18px] border border-white/[0.08] bg-white/[0.04]" />
          ) : viewMode === "3D" ? (
            <TowerViewerWrapper
              tower={activeTower}
              units={units}
              selectedUnitId={selectedUnit?.id ?? null}
              mode="BUILDER"
              onSelectUnit={setSelectedUnit}
            />
          ) : viewMode === "GRID" ? (
            <InventoryGrid
              units={units}
              mode="BUILDER"
              onSelectUnit={setSelectedUnit}
            />
          ) : (
            <div className="overflow-x-auto rounded-[18px] border border-white/[0.09] bg-[#121419]/90 backdrop-blur-md">
              <table className="min-w-full divide-y divide-white/[0.07] text-left text-sm">
                <thead className="bg-[#0D0E11] text-[11px] font-semibold uppercase tracking-wider text-[#9298A5]">
                  <tr>
                    <th className="px-4 py-3">Unit</th>
                    <th className="px-4 py-3">Floor</th>
                    <th className="px-4 py-3">BHK</th>
                    <th className="px-4 py-3">Carpet Area</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Rate / sq ft</th>
                    <th className="px-4 py-3">Facing</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {units.map((u) => (
                    <tr key={u.id} className="transition-colors hover:bg-white/[0.03]">
                      <td className="px-4 py-3 font-semibold text-[#F5F6F8]">
                        {u.unitNumber}
                      </td>
                      <td className="px-4 py-3 text-[#9298A5]">
                        Floor {u.floor}
                      </td>
                      <td className="px-4 py-3 text-[#F5F6F8]">{u.bhk} BHK</td>
                      <td className="px-4 py-3 tabular-nums text-[#9298A5]">
                        {u.carpetArea.toLocaleString("en-IN")} sq ft
                      </td>
                      <td className="px-4 py-3 font-medium tabular-nums text-[#F5F6F8]">
                        {formatCurrency(u.price)}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-[#9298A5]">
                        {formatCompactCurrency(u.pricePerSqFt)}
                      </td>
                      <td className="px-4 py-3 text-[#9298A5]">
                        {formatFacing(u.facing)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={u.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedUnit(u)}
                          className="rounded-[9px] border border-white/[0.1] bg-white/[0.04] px-3 py-1 text-xs font-semibold text-[#F5F6F8] hover:border-[#527BFF]/50 hover:bg-[#527BFF]/15"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Tower Create / Edit Modal */}
      {towerModalOpen && (
        <div
          className="fixed inset-0 z-50 !mt-0 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          onClick={() => setTowerModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="tower-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[20px] border border-white/[0.12] bg-[#121419] p-6 text-[#F5F6F8] shadow-2xl"
          >
            <h3 id="tower-modal-title" className="text-lg font-semibold text-[#F5F6F8]">
              {editingTower ? "Edit Tower" : "Add New Tower"}
            </h3>
            <form onSubmit={handleSaveTower} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#9298A5]">
                  Tower Name
                </label>
                <input
                  type="text"
                  required
                  value={towerName}
                  onChange={(e) => setTowerName(e.target.value)}
                  placeholder="e.g., Tower C"
                  className="glass-input"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#9298A5]">
                  Unit Prefix Code
                </label>
                <input
                  type="text"
                  required
                  maxLength={10}
                  value={towerCode}
                  onChange={(e) => setTowerCode(e.target.value.toUpperCase())}
                  placeholder="e.g., C (generates C-101, C-102...)"
                  className="glass-input uppercase"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setTowerModalOpen(false)}
                  className="rounded-[12px] border border-white/[0.1] bg-white/[0.04] px-4 py-2 text-sm font-medium text-[#F5F6F8] hover:bg-white/[0.08]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingTower}
                  className="rounded-[12px] bg-[#527BFF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4169F0] disabled:opacity-50"
                >
                  {savingTower ? "Saving..." : editingTower ? "Save Tower" : "Add Tower"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Project Modal */}
      <ProjectFormModal
        open={editProjectOpen}
        initialData={project}
        onClose={() => setEditProjectOpen(false)}
        onSaved={() => loadProject(false)}
      />

      {/* Unit Details / Editor Modal */}
      <UnitDetailsModal
        unit={selectedUnit}
        towerName={activeTower?.name ?? ""}
        projectName={project.name}
        mode="BUILDER"
        onClose={() => setSelectedUnit(null)}
        onUpdated={async () => {
          await Promise.all([
            loadProject(false),
            loadTowerInventory(selectedTowerId, false),
          ]);
          setSelectedUnit(null);
        }}
      />
    </div>
  );
}
