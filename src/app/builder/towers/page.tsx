"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Layers,
  Search,
} from "lucide-react";
import { useLivePolling } from "@/hooks/useLivePolling";
import type { BuilderAnalytics, ProjectSummary } from "@/types/inventory";

export default function BuilderTowersPage() {
  const [analytics, setAnalytics] = useState<BuilderAnalytics | null>(null);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [search, setSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTowers = useCallback(async (background = false) => {
    if (!background) setLoading(true);
    setError(null);
    try {
      const [aRes, pRes] = await Promise.all([
        fetch("/api/builder/analytics", { cache: "no-store" }),
        fetch("/api/projects", { cache: "no-store" }),
      ]);
      const aJson = await aRes.json();
      const pJson = await pRes.json();
      if (!aRes.ok || !pRes.ok) {
        if (!background) {
          setError(aJson.error || pJson.error || "Failed to load towers.");
        }
        return;
      }
      setAnalytics(aJson);
      setProjects(pJson.projects ?? []);
    } catch {
      if (!background) setError("Network error while loading towers.");
    } finally {
      if (!background) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTowers(false);
  }, [loadTowers]);

  useLivePolling(() => loadTowers(true), 10000);

  const filteredTowers = useMemo(() => {
    const stats = analytics?.towerStats ?? [];
    const q = search.trim().toLowerCase();
    return stats.filter((t) => {
      const matchesProject =
        projectFilter === "ALL" || t.projectId === projectFilter;
      const matchesQuery =
        !q ||
        t.towerName.toLowerCase().includes(q) ||
        t.towerCode.toLowerCase().includes(q) ||
        t.projectName.toLowerCase().includes(q);
      return matchesProject && matchesQuery;
    });
  }, [analytics, search, projectFilter]);

  const summary = analytics?.summary;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#527BFF]">
            Tower Infrastructure
          </p>
          <h1 className="mt-1 text-[28px] font-semibold tracking-tight text-[var(--text-primary)]">
            Towers &amp; Inventory
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Inspect live tower-wise floor counts, unit availability, and jump directly into 3D or 2D inventory management.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-[#16866A]/30 bg-[#16866A]/10 px-3 py-1 text-xs font-semibold text-[#16866A]">
          <span className="h-2 w-2 rounded-full bg-[#16866A] motion-safe:animate-pulse" />
          Live · Auto-sync
        </span>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-[14px] border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Total Towers</span>
            <Layers className="h-4 w-4 text-[#527BFF]" />
          </div>
          <p className="mt-2.5 text-[28px] font-semibold leading-none tabular-nums text-[var(--text-primary)]">
            {loading ? "—" : summary?.totalTowers ?? 0}
          </p>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Total Units</span>
            <Building2 className="h-4 w-4 text-[#527BFF]" />
          </div>
          <p className="mt-2.5 text-[28px] font-semibold leading-none tabular-nums text-[var(--text-primary)]">
            {loading ? "—" : summary?.totalUnits ?? 0}
          </p>
        </div>

        <div className="rounded-[18px] border border-emerald-500/25 bg-emerald-500/[0.07] p-5 backdrop-blur-md">
          <div className="flex items-center justify-between text-xs text-emerald-300">
            <span>Available Units</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2.5 text-[28px] font-semibold leading-none tabular-nums text-[var(--text-primary)]">
            {loading ? "—" : summary?.availableUnits ?? 0}
          </p>
        </div>

        <div className="rounded-[18px] border border-amber-500/25 bg-amber-500/[0.07] p-5 backdrop-blur-md">
          <div className="flex items-center justify-between text-xs text-amber-300">
            <span>Units on Hold</span>
            <Clock className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2.5 text-[28px] font-semibold leading-none tabular-nums text-[var(--text-primary)]">
            {loading ? "—" : summary?.onHoldUnits ?? 0}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tower name, code, or project..."
            aria-label="Search towers"
            className="glass-input pl-9"
          />
        </div>

        <select
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          aria-label="Filter towers by project"
          className="glass-input w-auto min-w-[200px]"
        >
          <option value="ALL">All Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {/* Tower Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="h-56 animate-pulse rounded-[18px] border border-[var(--border-glass)] bg-[var(--bg-glass)]"
            />
          ))}
        </div>
      ) : filteredTowers.length === 0 ? (
        <div className="rounded-[20px] border border-dashed border-[var(--border-glass-strong)] bg-[var(--bg-glass)] p-12 text-center">
          <Layers className="mx-auto h-10 w-10 text-[var(--text-secondary)]" />
          <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
            No matching towers found
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredTowers.map((t) => {
            const availPct =
              t.totalUnits > 0 ? Math.round((t.availableUnits / t.totalUnits) * 100) : 0;
            const holdPct =
              t.totalUnits > 0 ? Math.round((t.onHoldUnits / t.totalUnits) * 100) : 0;
            const bookedPct =
              t.totalUnits > 0 ? Math.round((t.bookedUnits / t.totalUnits) * 100) : 0;

            return (
              <div
                key={t.towerId}
                className="glass-panel flex flex-col justify-between p-5 transition-all hover:-translate-y-0.5 hover:border-[#527BFF]/45"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-[#527BFF]">
                        {t.projectName}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                          {t.towerName}
                        </h2>
                        <span className="rounded border border-[var(--border-glass-strong)] bg-[var(--bg-glass)] px-1.5 py-0.5 font-mono text-xs font-semibold text-[var(--text-secondary)]">
                          {t.towerCode}
                        </span>
                      </div>
                    </div>
                    <span className="rounded-lg border border-[var(--border-glass)] bg-[var(--bg-glass)] px-2.5 py-1 text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                      {t.totalFloors} Floors
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-[12px] border border-[var(--border-glass)] bg-[var(--bg-glass)] p-3 text-center text-xs tabular-nums">
                    <div>
                      <span className="block font-semibold text-emerald-400">
                        {t.availableUnits}
                      </span>
                      <span className="text-[11px] text-[var(--text-secondary)]">
                        Avail
                      </span>
                    </div>
                    <div>
                      <span className="block font-semibold text-amber-400">
                        {t.onHoldUnits}
                      </span>
                      <span className="text-[11px] text-[var(--text-secondary)]">
                        Hold
                      </span>
                    </div>
                    <div>
                      <span className="block font-semibold text-rose-400">
                        {t.bookedUnits}
                      </span>
                      <span className="text-[11px] text-[var(--text-secondary)]">
                        Booked
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                    <div className="bg-emerald-500" style={{ width: `${availPct}%` }} />
                    <div className="bg-amber-500" style={{ width: `${holdPct}%` }} />
                    <div className="bg-rose-500" style={{ width: `${bookedPct}%` }} />
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[var(--border-glass)] pt-4">
                  <span className="text-xs tabular-nums text-[var(--text-secondary)]">
                    {t.totalUnits} total units
                  </span>
                  <Link
                    href={`/builder/projects/${t.projectId}`}
                    className="inline-flex items-center gap-1.5 rounded-[11px] bg-[#527BFF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#4169F0]"
                  >
                    Open Inventory
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
