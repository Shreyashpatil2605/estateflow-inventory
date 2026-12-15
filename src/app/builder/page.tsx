"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  Layers,
  Home,
  CheckCircle2,
  Clock,
  BookmarkCheck,
  Plus,
  Pencil,
  Trash2,
  ArrowRight,
  MapPin,
  Calendar,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";
import { ProjectCoverImage } from "@/components/ProjectCoverImage";
import { ProjectFormModal, type ProjectFormInitial } from "@/components/ProjectFormModal";
import { formatCompactCurrency, formatDate } from "@/lib/format";
import type { BuilderAnalytics, ProjectSummary } from "@/types/inventory";

export default function BuilderDashboardPage() {
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [analytics, setAnalytics] = useState<BuilderAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectFormInitial | null>(
    null
  );
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [projRes, analyticsRes] = await Promise.all([
        fetch("/api/projects"),
        fetch("/api/builder/analytics"),
      ]);

      const projJson = await projRes.json();
      const analyticsJson = await analyticsRes.json();

      if (!projRes.ok || !analyticsRes.ok) {
        setError(
          projJson.error ||
            analyticsJson.error ||
            "Failed to load builder dashboard."
        );
        return;
      }

      setProjects(projJson.projects);
      setAnalytics(analyticsJson);
    } catch {
      setError("Network error while loading builder dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function handleDeleteProject(project: ProjectSummary) {
    if (
      !window.confirm(
        `Delete "${project.name}"? This is only permitted if no units are booked or on hold.`
      )
    ) {
      return;
    }

    setDeletingId(project.id);
    setActionError(null);
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        setActionError(json.error || "Unable to delete project.");
        return;
      }
      await loadDashboard();
    } catch {
      setActionError("Network error while deleting project.");
    } finally {
      setDeletingId(null);
    }
  }

  const summary = analytics?.summary;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#527BFF]">
            Portfolio Command
          </p>
          <h1 className="mt-1 text-[28px] font-semibold tracking-tight text-[#F5F6F8]">
            Builder Portfolio Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#9298A5]">
            Manage residential projects, configure towers, generate unit inventories, and track live sales status.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingProject(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#527BFF] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(82,123,255,0.22)] transition-all hover:bg-[#4169F0] active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          New Project
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-[14px] border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {actionError && (
        <div className="flex items-start justify-between gap-2 rounded-[14px] border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-xs font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Analytics KPI Cards */}
      <section id="analytics">
        {loading ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-[18px] border border-white/[0.08] bg-white/[0.04]"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-[18px] border border-[#16866A]/20 bg-gradient-to-br from-[#16866A]/[0.08] via-[var(--bg-surface)] to-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:border-[#16866A]/35">
              <div className="flex items-center justify-between text-xs font-semibold text-[#16866A]">
                <span>Total Projects</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#16866A]/15 text-[#16866A]">
                  <Building2 className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2.5 text-[28px] font-bold leading-none tabular-nums text-[var(--text-primary)]">
                {summary?.totalProjects ?? 0}
              </p>
            </div>

            <div className="rounded-[18px] border border-[#9B83D5]/25 bg-gradient-to-br from-[#9B83D5]/[0.10] via-[var(--bg-surface)] to-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:border-[#9B83D5]/45">
              <div className="flex items-center justify-between text-xs font-semibold text-[#7C5EC2]">
                <span>Total Towers</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#9B83D5]/18 text-[#7C5EC2]">
                  <Layers className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2.5 text-[28px] font-bold leading-none tabular-nums text-[var(--text-primary)]">
                {summary?.totalTowers ?? 0}
              </p>
            </div>

            <div className="rounded-[18px] border border-[var(--border-glass)] bg-gradient-to-br from-[#344054]/[0.05] via-[var(--bg-surface)] to-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:border-[var(--border-glass-strong)]">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
                <span>Total Units</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--bg-glass-hover)] text-[var(--text-primary)]">
                  <Home className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2.5 text-[28px] font-bold leading-none tabular-nums text-[var(--text-primary)]">
                {summary?.totalUnits ?? 0}
              </p>
            </div>

            <div className="rounded-[18px] border border-[#16866A]/25 bg-gradient-to-br from-[#16866A]/[0.12] via-[var(--bg-surface)] to-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:border-[#16866A]/45">
              <div className="flex items-center justify-between text-xs font-semibold text-[#16866A]">
                <span>Available</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#16866A]/15 text-[#16866A]">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2.5 text-[28px] font-bold leading-none tabular-nums text-[var(--text-primary)]">
                {summary?.availableUnits ?? 0}
              </p>
            </div>

            <div className="rounded-[18px] border border-[#E8AC42]/35 bg-gradient-to-br from-[#E8AC42]/[0.14] via-[var(--bg-surface)] to-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:border-[#E8AC42]/55">
              <div className="flex items-center justify-between text-xs font-semibold text-[#B47D11]">
                <span>On Hold</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E8AC42]/20 text-[#B47D11]">
                  <Clock className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2.5 text-[28px] font-bold leading-none tabular-nums text-[var(--text-primary)]">
                {summary?.onHoldUnits ?? 0}
              </p>
            </div>

            <div className="rounded-[18px] border border-[#F07859]/30 bg-gradient-to-br from-[#F07859]/[0.12] via-[var(--bg-surface)] to-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:border-[#F07859]/50">
              <div className="flex items-center justify-between text-xs font-semibold text-[#C84E2F]">
                <span>Booked</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F07859]/18 text-[#C84E2F]">
                  <BookmarkCheck className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2.5 text-[28px] font-bold leading-none tabular-nums text-[var(--text-primary)]">
                {summary?.bookedUnits ?? 0}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Projects Section */}
      <section id="projects" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[19px] font-semibold tracking-tight text-[#F5F6F8]">
            Your Projects
          </h2>
          <span className="text-xs font-medium text-[#9298A5]">
            {projects.length} project{projects.length === 1 ? "" : "s"}
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 2 }).map((_, i) => (
              <div
                key={i}
                className="h-80 animate-pulse rounded-[18px] border border-white/[0.08] bg-white/[0.04]"
              />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-white/[0.14] bg-white/[0.03] p-12 text-center">
            <Building2 className="mx-auto h-10 w-10 text-[#9298A5]" />
            <h3 className="mt-3 text-base font-semibold text-[#F5F6F8]">
              No projects yet
            </h3>
            <p className="mt-1 text-sm text-[#9298A5]">
              Create your first real estate project to add towers and generate unit inventory.
            </p>
            <button
              type="button"
              onClick={() => {
                setEditingProject(null);
                setModalOpen(true);
              }}
              className="mt-4 inline-flex items-center gap-2 rounded-[12px] bg-[#527BFF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4169F0]"
            >
              <Plus className="h-4 w-4" />
              Create First Project
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <div
                key={project.id}
                className="group flex flex-col overflow-hidden rounded-[20px] border border-white/[0.09] bg-[#121419]/90 backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-[#527BFF]/40"
              >
                <div className="relative h-44 w-full overflow-hidden bg-[#0D0E11]">
                  <ProjectCoverImage
                    src={project.coverImage}
                    alt={project.name}
                    className="h-full w-full object-cover opacity-90 transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#121419] via-transparent to-transparent" />
                  <div className="absolute right-3 top-3 rounded-full border border-white/[0.14] bg-[#0D0E11]/85 px-2.5 py-1 text-xs font-semibold text-[#F5F6F8] backdrop-blur-md">
                    {project.towerCount} Tower{project.towerCount === 1 ? "" : "s"}
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-lg font-semibold text-[#F5F6F8]">
                    {project.name}
                  </h3>
                  <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-[#9298A5]">
                    <MapPin className="h-3.5 w-3.5 text-[#527BFF]" />
                    {project.area}, {project.city}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-[#9298A5]">
                    <Calendar className="h-3.5 w-3.5 text-[#9298A5]/70" />
                    Possession: {formatDate(project.possessionDate)}
                  </p>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-[12px] border border-white/[0.07] bg-white/[0.03] p-2.5 text-center text-xs">
                    <div>
                      <span className="block font-semibold tabular-nums text-emerald-400">
                        {project.availableUnits}
                      </span>
                      <span className="text-[11px] text-[#9298A5]">Avail</span>
                    </div>
                    <div>
                      <span className="block font-semibold tabular-nums text-amber-400">
                        {project.onHoldUnits}
                      </span>
                      <span className="text-[11px] text-[#9298A5]">Hold</span>
                    </div>
                    <div>
                      <span className="block font-semibold tabular-nums text-rose-400">
                        {project.bookedUnits}
                      </span>
                      <span className="text-[11px] text-[#9298A5]">Booked</span>
                    </div>
                  </div>

                  {project.startingPrice !== null && (
                    <p className="mt-3 text-xs font-medium text-[#9298A5]">
                      Starting from{" "}
                      <span className="font-semibold text-[#F5F6F8]">
                        {formatCompactCurrency(project.startingPrice)}
                      </span>
                    </p>
                  )}

                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-white/[0.08] pt-4">
                    <Link
                      href={`/builder/projects/${project.id}`}
                      className="inline-flex items-center gap-1.5 rounded-[11px] bg-[#527BFF] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4169F0]"
                    >
                      Manage Inventory
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProject({
                            id: project.id,
                            name: project.name,
                            city: project.city,
                            area: project.area,
                            description: project.description,
                            possessionDate: project.possessionDate,
                            coverImage: project.coverImage,
                          });
                          setModalOpen(true);
                        }}
                        className="rounded-[10px] border border-white/[0.1] bg-white/[0.04] p-2 text-[#9298A5] transition-colors hover:border-white/[0.2] hover:text-[#F5F6F8]"
                        title="Edit project"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === project.id}
                        onClick={() => handleDeleteProject(project)}
                        className="rounded-[10px] border border-rose-500/25 bg-rose-500/10 p-2 text-rose-400 transition-colors hover:bg-rose-500/20 disabled:opacity-50"
                        title="Delete project"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Tower-wise Inventory Statistics */}
      <section id="towers" className="space-y-4">
        <h2 className="text-[19px] font-semibold tracking-tight text-[#F5F6F8]">
          Tower-Wise Inventory Statistics
        </h2>
        <div className="overflow-x-auto rounded-[18px] border border-white/[0.09] bg-[#121419]/90 backdrop-blur-md">
          <table className="min-w-full divide-y divide-white/[0.07] text-left text-sm">
            <thead className="bg-[#0D0E11] text-[11px] font-semibold uppercase tracking-wider text-[#9298A5]">
              <tr>
                <th className="px-5 py-3.5">Project</th>
                <th className="px-5 py-3.5">Tower</th>
                <th className="px-5 py-3.5 text-center">Floors</th>
                <th className="px-5 py-3.5 text-center">Total Units</th>
                <th className="px-5 py-3.5 text-center text-emerald-400">Available</th>
                <th className="px-5 py-3.5 text-center text-amber-400">On Hold</th>
                <th className="px-5 py-3.5 text-center text-rose-400">Booked</th>
                <th className="px-5 py-3.5">Occupancy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {!analytics || analytics.towerStats.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-5 py-8 text-center text-sm text-[#9298A5]"
                  >
                    No towers configured yet. Open a project to add towers and generate units.
                  </td>
                </tr>
              ) : (
                analytics.towerStats.map((stat) => {
                  const committed = stat.bookedUnits + stat.onHoldUnits;
                  const pct =
                    stat.totalUnits > 0
                      ? Math.round((committed / stat.totalUnits) * 100)
                      : 0;

                  return (
                    <tr key={stat.towerId} className="transition-colors hover:bg-white/[0.03]">
                      <td className="px-5 py-3.5 font-medium text-[#F5F6F8]">
                        <Link
                          href={`/builder/projects/${stat.projectId}`}
                          className="transition-colors hover:text-[#527BFF]"
                        >
                          {stat.projectName}
                        </Link>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-semibold text-[#F5F6F8]">
                          {stat.towerName}
                        </span>{" "}
                        <span className="rounded border border-white/[0.1] bg-white/[0.05] px-1.5 py-0.5 font-mono text-xs text-[#9298A5]">
                          {stat.towerCode}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-center tabular-nums text-[#9298A5]">
                        {stat.totalFloors}
                      </td>
                      <td className="px-5 py-3.5 text-center font-semibold tabular-nums text-[#F5F6F8]">
                        {stat.totalUnits}
                      </td>
                      <td className="px-5 py-3.5 text-center font-semibold tabular-nums text-emerald-400">
                        {stat.availableUnits}
                      </td>
                      <td className="px-5 py-3.5 text-center font-semibold tabular-nums text-amber-400">
                        {stat.onHoldUnits}
                      </td>
                      <td className="px-5 py-3.5 text-center font-semibold tabular-nums text-rose-400">
                        {stat.bookedUnits}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-24 overflow-hidden rounded-full bg-white/[0.08]">
                            <div
                              className="h-full rounded-full bg-[#527BFF]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-xs font-medium tabular-nums text-[#9298A5]">
                            {pct}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Workspace Settings Summary Anchor */}
      <section
        id="settings"
        className="glass-card flex flex-wrap items-center justify-between gap-4 p-5"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-[12px] border border-[#527BFF]/30 bg-[#527BFF]/10 text-[#527BFF]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#F5F6F8]">
              Atomic Inventory & Role-Based Controls Active
            </h3>
            <p className="text-xs text-[#9298A5]">
              PostgreSQL row-level transactions enforce max 2 buyer holds and prevent concurrent double reservations.
            </p>
          </div>
        </div>
        <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
          System Operational
        </span>
      </section>

      <ProjectFormModal
        open={modalOpen}
        initialData={editingProject}
        onClose={() => setModalOpen(false)}
        onSaved={loadDashboard}
      />
    </div>
  );
}
