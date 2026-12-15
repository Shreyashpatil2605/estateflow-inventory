"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Calendar,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { ProjectCoverImage } from "@/components/ProjectCoverImage";
import {
  ProjectFormModal,
  type ProjectFormInitial,
} from "@/components/ProjectFormModal";
import { formatCompactCurrency, formatDate } from "@/lib/format";
import type { ProjectSummary } from "@/types/inventory";

export default function BuilderProjectsPage() {
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectFormInitial | null>(
    null
  );
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/projects");
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to load projects.");
        return;
      }
      setProjects(json.projects ?? []);
    } catch {
      setError("Network error while loading projects.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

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
      await loadProjects();
    } catch {
      setActionError("Network error while deleting project.");
    } finally {
      setDeletingId(null);
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.area.toLowerCase().includes(q)
    );
  }, [projects, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#527BFF]">
            Developments
          </p>
          <h1 className="mt-1 text-[28px] font-semibold tracking-tight text-[var(--text-primary)]">
            Projects Directory
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Create, edit, and open residential developments to manage towers and unit inventory.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingProject(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#527BFF] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(82,123,255,0.22)] transition-all hover:bg-[#4169F0]"
        >
          <Plus className="h-4 w-4" />
          New Project
        </button>
      </div>

      <div className="glass-panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by project name, city, or area..."
            aria-label="Search projects"
            className="glass-input pl-9"
          />
        </div>
        <span className="text-xs font-medium text-[var(--text-secondary)]">
          Showing {filtered.length} of {projects.length} project
          {projects.length === 1 ? "" : "s"}
        </span>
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

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="h-80 animate-pulse rounded-[18px] border border-[var(--border-glass)] bg-[var(--bg-glass)]"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-[20px] border border-dashed border-[var(--border-glass-strong)] bg-[var(--bg-glass)] p-12 text-center">
          <Building2 className="mx-auto h-10 w-10 text-[var(--text-secondary)]" />
          <h2 className="mt-3 text-base font-semibold text-[var(--text-primary)]">
            No matching projects
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Try clearing your search or create a new residential project.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project) => (
            <div
              key={project.id}
              className="group glass-panel flex flex-col overflow-hidden transition-all hover:-translate-y-0.5 hover:border-[#527BFF]/45"
            >
              <div className="relative h-44 w-full overflow-hidden bg-[var(--bg-sidebar)]">
                <ProjectCoverImage
                  src={project.coverImage}
                  alt={project.name}
                  className="h-full w-full object-cover opacity-90 transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute right-3 top-3 rounded-full border border-[var(--border-glass-strong)] bg-[var(--bg-sidebar)]/90 px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] backdrop-blur-md">
                  {project.towerCount} Tower{project.towerCount === 1 ? "" : "s"}
                </div>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                  {project.name}
                </h2>
                <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                  <MapPin className="h-3.5 w-3.5 text-[#527BFF]" />
                  {project.area}, {project.city}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                  <Calendar className="h-3.5 w-3.5 opacity-70" />
                  Possession: {formatDate(project.possessionDate)}
                </p>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-[12px] border border-[var(--border-glass)] bg-[var(--bg-glass)] p-2.5 text-center text-xs">
                  <div>
                    <span className="block font-semibold tabular-nums text-emerald-400">
                      {project.availableUnits}
                    </span>
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      Avail
                    </span>
                  </div>
                  <div>
                    <span className="block font-semibold tabular-nums text-amber-400">
                      {project.onHoldUnits}
                    </span>
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      Hold
                    </span>
                  </div>
                  <div>
                    <span className="block font-semibold tabular-nums text-rose-400">
                      {project.bookedUnits}
                    </span>
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      Booked
                    </span>
                  </div>
                </div>

                {project.startingPrice !== null && (
                  <p className="mt-3 text-xs font-medium text-[var(--text-secondary)]">
                    Starting from{" "}
                    <span className="font-semibold text-[var(--text-primary)]">
                      {formatCompactCurrency(project.startingPrice)}
                    </span>
                  </p>
                )}

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-[var(--border-glass)] pt-4">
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
                      className="rounded-[10px] border border-[var(--border-glass)] bg-[var(--bg-glass)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      title="Edit project"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === project.id}
                      onClick={() => handleDeleteProject(project)}
                      className="rounded-[10px] border border-rose-500/25 bg-rose-500/10 p-2 text-rose-400 hover:bg-rose-500/20 disabled:opacity-50"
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

      <ProjectFormModal
        open={modalOpen}
        initialData={editingProject}
        onClose={() => setModalOpen(false)}
        onSaved={loadProjects}
      />
    </div>
  );
}
