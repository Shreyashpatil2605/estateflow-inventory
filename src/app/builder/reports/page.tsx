"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Building2,
  CheckCircle2,
  Clock,
  IndianRupee,
  Layers,
  Percent,
} from "lucide-react";
import { useLivePolling } from "@/hooks/useLivePolling";
import {
  DEMO_BOOKINGS,
  DEMO_BUYERS,
  DEMO_MONTHLY_TRENDS,
} from "@/lib/demo-records";
import { formatCompactCurrency, formatDate } from "@/lib/format";
import type { BuilderAnalytics, ProjectSummary, UnitItem } from "@/types/inventory";

type ReportTab = "INVENTORY" | "TOWER" | "BOOKING" | "BUYER";

export default function BuilderReportsPage() {
  const [analytics, setAnalytics] = useState<BuilderAnalytics | null>(null);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [allUnits, setAllUnits] = useState<(UnitItem & { towerId: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [dateRange, setDateRange] = useState<"30D" | "90D" | "YTD" | "ALL">("ALL");
  const [activeReport, setActiveReport] = useState<ReportTab>("INVENTORY");

  const loadReports = useCallback(async (background = false) => {
    if (!background) setLoading(true);
    try {
      const [aRes, pRes] = await Promise.all([
        fetch("/api/builder/analytics", { cache: "no-store" }),
        fetch("/api/projects", { cache: "no-store" }),
      ]);
      const aJson = aRes.ok ? await aRes.json() : null;
      const pJson = pRes.ok ? await pRes.json() : null;

      if (aJson) {
        setAnalytics(aJson);
        const towerIds: string[] = (aJson.towerStats ?? []).map(
          (t: { towerId: string }) => t.towerId
        );
        if (towerIds.length > 0) {
          const invResponses = await Promise.all(
            towerIds.map((id) =>
              fetch(`/api/towers/${id}/inventory`, { cache: "no-store" }).then((r) =>
                r.ok ? r.json() : null
              )
            )
          );
          const merged: (UnitItem & { towerId: string })[] = [];
          invResponses.forEach((inv, idx) => {
            const tId = towerIds[idx];
            if (inv?.units) {
              for (const u of inv.units as UnitItem[]) {
                merged.push({ ...u, towerId: tId });
              }
            }
          });
          setAllUnits(merged);
        } else {
          setAllUnits([]);
        }
      }
      if (pJson?.projects) setProjects(pJson.projects);
    } finally {
      if (!background) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReports(false);
  }, [loadReports]);

  useLivePolling(() => loadReports(true), 10000);

  const filteredTowers = useMemo(() => {
    const stats = analytics?.towerStats ?? [];
    if (projectFilter === "ALL") return stats;
    return stats.filter((t) => t.projectId === projectFilter);
  }, [analytics, projectFilter]);

  const filteredProjects = useMemo(() => {
    if (projectFilter === "ALL") return projects;
    return projects.filter((p) => p.id === projectFilter);
  }, [projects, projectFilter]);

  const filteredUnits = useMemo(() => {
    if (projectFilter === "ALL") return allUnits;
    const allowedTowerIds = new Set(filteredTowers.map((t) => t.towerId));
    return allUnits.filter((u) => allowedTowerIds.has(u.towerId));
  }, [allUnits, filteredTowers, projectFilter]);

  const kpi = useMemo(() => {
    const total = filteredTowers.reduce((s, t) => s + t.totalUnits, 0);
    const available = filteredTowers.reduce((s, t) => s + t.availableUnits, 0);
    const onHold = filteredTowers.reduce((s, t) => s + t.onHoldUnits, 0);
    const booked = filteredTowers.reduce((s, t) => s + t.bookedUnits, 0);
    const occupancy =
      total > 0 ? Math.round(((booked + onHold) / total) * 100) : 0;
    const bookedValue = filteredUnits
      .filter((u) => u.status === "BOOKED")
      .reduce((sum, u) => sum + u.price, 0);
    const availableValue = filteredUnits
      .filter((u) => u.status === "AVAILABLE")
      .reduce((sum, u) => sum + u.price, 0);
    const onHoldValue = filteredUnits
      .filter((u) => u.status === "ON_HOLD")
      .reduce((sum, u) => sum + u.price, 0);
    const totalValue = availableValue + onHoldValue + bookedValue;

    return {
      total,
      available,
      onHold,
      booked,
      occupancy,
      bookedValue,
      availableValue,
      onHoldValue,
      totalValue,
    };
  }, [filteredTowers, filteredUnits]);

  const bhkCounts = useMemo(() => {
    const counts = { 1: 0, 2: 0, 3: 0 };
    for (const u of filteredUnits) {
      if (u.bhk === 1 || u.bhk === 2 || u.bhk === 3) {
        counts[u.bhk] += 1;
      }
    }
    return counts;
  }, [filteredUnits]);

  const visibleMonths = useMemo(() => {
    if (dateRange === "30D") return DEMO_MONTHLY_TRENDS.slice(-2);
    if (dateRange === "90D") return DEMO_MONTHLY_TRENDS.slice(-3);
    if (dateRange === "YTD") return DEMO_MONTHLY_TRENDS.slice(-5);
    return DEMO_MONTHLY_TRENDS;
  }, [dateRange]);

  const maxBookings = Math.max(1, ...visibleMonths.map((m) => m.bookings));
  const maxValueCr = Math.max(1, ...visibleMonths.map((m) => m.valueCr));

  // Donut SVG math
  const donutRadius = 46;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const availFrac = kpi.total > 0 ? kpi.available / kpi.total : 0;
  const holdFrac = kpi.total > 0 ? kpi.onHold / kpi.total : 0;
  const bookedFrac = kpi.total > 0 ? kpi.booked / kpi.total : 0;

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#527BFF]">
            Intelligence &amp; Reporting
          </p>
          <h1 className="mt-1 text-[28px] font-semibold tracking-tight text-[var(--text-primary)]">
            Reports &amp; Analytics
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Live PostgreSQL inventory telemetry paired with clearly labelled demonstration historical trends.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#16866A]/30 bg-[#16866A]/10 px-3 py-1 text-xs font-semibold text-[#16866A]">
            <span className="h-2 w-2 rounded-full bg-[#16866A] motion-safe:animate-pulse" />
            Live · Auto-sync
          </span>
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            aria-label="Filter analytics by project"
            className="glass-input w-auto min-w-[190px]"
          >
            <option value="ALL">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={dateRange}
            onChange={(e) =>
              setDateRange(e.target.value as "30D" | "90D" | "YTD" | "ALL")
            }
            aria-label="Filter analytics by date range"
            className="glass-input w-auto min-w-[155px]"
          >
            <option value="ALL">All Time</option>
            <option value="YTD">Year to Date</option>
            <option value="90D">Last 90 Days</option>
            <option value="30D">Last 30 Days</option>
          </select>
        </div>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-[18px] border border-[#16866A]/20 bg-gradient-to-br from-[#16866A]/[0.08] via-[var(--bg-surface)] to-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between text-xs font-semibold text-[#16866A]">
            <span>Total Inventory</span>
            <Layers className="h-4 w-4 text-[#16866A]" />
          </div>
          <p className="mt-2 text-[26px] font-bold tabular-nums text-[var(--text-primary)]">
            {loading ? "—" : kpi.total}
          </p>
        </div>

        <div className="rounded-[18px] border border-[#16866A]/25 bg-gradient-to-br from-[#16866A]/[0.12] via-[var(--bg-surface)] to-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between text-xs font-semibold text-[#16866A]">
            <span>Available Units</span>
            <CheckCircle2 className="h-4 w-4 text-[#16866A]" />
          </div>
          <p className="mt-2 text-[26px] font-bold tabular-nums text-[var(--text-primary)]">
            {loading ? "—" : kpi.available}
          </p>
        </div>

        <div className="rounded-[18px] border border-[#E8AC42]/35 bg-gradient-to-br from-[#E8AC42]/[0.14] via-[var(--bg-surface)] to-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between text-xs font-semibold text-[#B47D11]">
            <span>Units on Hold</span>
            <Clock className="h-4 w-4 text-[#E8AC42]" />
          </div>
          <p className="mt-2 text-[26px] font-bold tabular-nums text-[var(--text-primary)]">
            {loading ? "—" : kpi.onHold}
          </p>
        </div>

        <div className="rounded-[18px] border border-[#F07859]/30 bg-gradient-to-br from-[#F07859]/[0.12] via-[var(--bg-surface)] to-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between text-xs font-semibold text-[#C84E2F]">
            <span>Booked Units</span>
            <Building2 className="h-4 w-4 text-[#F07859]" />
          </div>
          <p className="mt-2 text-[26px] font-bold tabular-nums text-[var(--text-primary)]">
            {loading ? "—" : kpi.booked}
          </p>
        </div>

        <div className="rounded-[18px] border border-[#9B83D5]/30 bg-gradient-to-br from-[#9B83D5]/[0.12] via-[var(--bg-surface)] to-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between text-xs font-semibold text-[#7C5EC2]">
            <span>Occupancy %</span>
            <Percent className="h-4 w-4 text-[#9B83D5]" />
          </div>
          <p className="mt-2 text-[26px] font-bold tabular-nums text-[var(--text-primary)]">
            {loading ? "—" : `${kpi.occupancy}%`}
          </p>
        </div>

        <div className="rounded-[18px] border border-[#16866A]/25 bg-gradient-to-br from-[#E8AC42]/[0.10] via-[var(--bg-surface)] to-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between text-xs font-semibold text-[#16866A]">
            <span>Booked Value</span>
            <IndianRupee className="h-4 w-4 text-[#16866A]" />
          </div>
          <p className="mt-2 text-[22px] font-bold tabular-nums text-[var(--text-primary)]">
            {loading ? "—" : formatCompactCurrency(kpi.bookedValue)}
          </p>
        </div>
      </div>

      {/* 6 Charts Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Chart 1: Available vs On-Hold vs Booked */}
        <div className="glass-panel flex flex-col justify-between p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Available vs On-Hold vs Booked Units
            </h2>
            <span className="text-[11px] font-medium text-emerald-400">
              Live DB Data
            </span>
          </div>

          <div className="my-5 flex flex-col items-center gap-6 sm:flex-row">
            <div className="relative h-40 w-40 shrink-0">
              <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                <circle
                  cx="60"
                  cy="60"
                  r={donutRadius}
                  fill="none"
                  stroke="rgba(148,163,184,0.16)"
                  strokeWidth="14"
                />
                <circle
                  cx="60"
                  cy="60"
                  r={donutRadius}
                  fill="none"
                  stroke="#16866A"
                  strokeWidth="14"
                  strokeDasharray={`${availFrac * donutCircumference} ${donutCircumference}`}
                />
                <circle
                  cx="60"
                  cy="60"
                  r={donutRadius}
                  fill="none"
                  stroke="#E8AC42"
                  strokeWidth="14"
                  strokeDasharray={`${holdFrac * donutCircumference} ${donutCircumference}`}
                  strokeDashoffset={-availFrac * donutCircumference}
                />
                <circle
                  cx="60"
                  cy="60"
                  r={donutRadius}
                  fill="none"
                  stroke="#F07859"
                  strokeWidth="14"
                  strokeDasharray={`${bookedFrac * donutCircumference} ${donutCircumference}`}
                  strokeDashoffset={-(availFrac + holdFrac) * donutCircumference}
                />
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                  {kpi.total}
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Total Units
                </span>
              </div>
            </div>

            <div className="w-full flex-1 space-y-3 text-xs">
              <div className="flex items-center justify-between rounded-xl border border-[#16866A]/20 bg-[#16866A]/[0.06] px-3 py-2">
                <span className="inline-flex items-center gap-2 font-medium text-[var(--text-primary)]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#16866A]" />
                  Available
                </span>
                <div className="text-right">
                  <span className="font-semibold tabular-nums text-[var(--text-primary)]">
                    {kpi.available} ({Math.round(availFrac * 100)}%)
                  </span>
                  <span className="block text-[11px] tabular-nums text-[#16866A]">
                    {formatCompactCurrency(kpi.availableValue)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[#E8AC42]/25 bg-[#E8AC42]/[0.08] px-3 py-2">
                <span className="inline-flex items-center gap-2 font-medium text-[var(--text-primary)]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#E8AC42]" />
                  On Hold
                </span>
                <div className="text-right">
                  <span className="font-semibold tabular-nums text-[var(--text-primary)]">
                    {kpi.onHold} ({Math.round(holdFrac * 100)}%)
                  </span>
                  <span className="block text-[11px] tabular-nums text-[#B47D11] dark:text-amber-300">
                    {formatCompactCurrency(kpi.onHoldValue)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[#F07859]/25 bg-[#F07859]/[0.07] px-3 py-2">
                <span className="inline-flex items-center gap-2 font-medium text-[var(--text-primary)]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#F07859]" />
                  Booked
                </span>
                <div className="text-right">
                  <span className="font-semibold tabular-nums text-[var(--text-primary)]">
                    {kpi.booked} ({Math.round(bookedFrac * 100)}%)
                  </span>
                  <span className="block text-[11px] tabular-nums text-[#C84E2F] dark:text-[#F69B84]">
                    {formatCompactCurrency(kpi.bookedValue)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-[var(--border-glass)] pt-3.5 text-xs">
            <div>
              <span className="text-[11px] text-[var(--text-secondary)]">
                Total Portfolio Value
              </span>
              <p className="mt-0.5 text-sm font-bold tabular-nums text-[var(--text-primary)]">
                {formatCompactCurrency(kpi.totalValue)}
              </p>
            </div>
            <div className="text-right">
              <span className="text-[11px] text-[var(--text-secondary)]">
                Active Occupancy Rate
              </span>
              <p className="mt-0.5 text-sm font-bold tabular-nums text-[#16866A]">
                {kpi.occupancy}% committed
              </p>
            </div>
          </div>
        </div>

        {/* Chart 2: Tower-wise Occupancy */}
        <div className="glass-panel p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Tower-Wise Occupancy
            </h2>
            <span className="text-[11px] font-medium text-emerald-400">
              Live DB Data
            </span>
          </div>
          <div className="mt-5 max-h-[290px] space-y-4 overflow-y-auto pr-2">
            {filteredTowers.map((t) => {
              const occ =
                t.totalUnits > 0
                  ? Math.round(((t.bookedUnits + t.onHoldUnits) / t.totalUnits) * 100)
                  : 0;
              return (
                <div key={t.towerId} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--text-primary)]">
                      {t.projectName} · {t.towerName} ({t.towerCode})
                    </span>
                    <span className="font-semibold tabular-nums text-[#16866A]">
                      {occ}% occupied
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-white/[0.08]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#16866A] to-[#22B591] transition-all"
                      style={{ width: `${occ}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Chart 3: Project-wise Inventory */}
        <div className="glass-panel p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Project-Wise Inventory
            </h2>
            <span className="text-[11px] font-medium text-emerald-400">
              Live DB Data
            </span>
          </div>
          <div className="mt-5 space-y-4">
            {filteredProjects.map((p) => {
              const availW = p.totalUnits > 0 ? (p.availableUnits / p.totalUnits) * 100 : 0;
              const holdW = p.totalUnits > 0 ? (p.onHoldUnits / p.totalUnits) * 100 : 0;
              const bookedW = p.totalUnits > 0 ? (p.bookedUnits / p.totalUnits) * 100 : 0;
              return (
                <div key={p.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--text-primary)]">
                      {p.name}
                    </span>
                    <span className="tabular-nums text-[var(--text-secondary)]">
                      {p.totalUnits} units
                    </span>
                  </div>
                  <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-white/[0.08]">
                    <div className="bg-[#16866A]" style={{ width: `${availW}%` }} />
                    <div className="bg-[#E8AC42]" style={{ width: `${holdW}%` }} />
                    <div className="bg-[#F07859]" style={{ width: `${bookedW}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Chart 4: BHK-wise Unit Distribution */}
        <div className="glass-panel p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              BHK-Wise Unit Distribution
            </h2>
            <span className="text-[11px] font-medium text-emerald-400">
              Live DB Data
            </span>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-3">
            {([1, 2, 3] as const).map((bhk) => {
              const count = bhkCounts[bhk];
              const pct =
                filteredUnits.length > 0
                  ? Math.round((count / filteredUnits.length) * 100)
                  : 0;
              const accentClass =
                bhk === 1
                  ? "border-[#16866A]/25 bg-[#16866A]/[0.07] text-[#16866A]"
                  : bhk === 2
                  ? "border-[#E8AC42]/30 bg-[#E8AC42]/[0.09] text-[#B47D11]"
                  : "border-[#9B83D5]/30 bg-[#9B83D5]/[0.10] text-[#7C5EC2]";
              return (
                <div
                  key={bhk}
                  className={`rounded-[14px] border p-4 text-center ${accentClass}`}
                >
                  <p className="text-xs font-semibold text-[var(--text-secondary)]">
                    {bhk} BHK
                  </p>
                  <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                    {count}
                  </p>
                  <p className="mt-1 text-[11px] font-semibold">{pct}% share</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Chart 5: Booking Trends Over Time (Demo Trend) */}
        <div className="glass-panel p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Booking Trends Over Time
            </h2>
            <span className="rounded-full border border-[#527BFF]/30 bg-[#527BFF]/10 px-2 py-0.5 text-[10px] font-semibold text-[#527BFF]">
              Demo Trend Data
            </span>
          </div>
          <div className="mt-5 flex h-40 items-end justify-between gap-3">
            {visibleMonths.map((item) => {
              const hPct = Math.max(12, Math.round((item.bookings / maxBookings) * 100));
              return (
                <div
                  key={item.month}
                  className="flex flex-1 flex-col items-center gap-2"
                >
                  <span className="text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                    {item.bookings}
                  </span>
                  <div className="flex h-24 w-full items-end justify-center">
                    <div
                      className="w-full max-w-[38px] rounded-t-lg bg-gradient-to-t from-[#9B83D5] to-[#B7A2E8] transition-all hover:opacity-90"
                      style={{ height: `${hPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-[var(--text-secondary)]">
                    {item.month}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Chart 6: Monthly Booking Value (Demo Trend) */}
        <div className="glass-panel p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Monthly Booking Value (Cr)
            </h2>
            <span className="rounded-full border border-[#527BFF]/30 bg-[#527BFF]/10 px-2 py-0.5 text-[10px] font-semibold text-[#527BFF]">
              Demo Trend Data
            </span>
          </div>
          <div className="mt-5 flex h-40 items-end justify-between gap-3">
            {visibleMonths.map((item) => {
              const hPct = Math.max(12, Math.round((item.valueCr / maxValueCr) * 100));
              return (
                <div
                  key={item.month}
                  className="flex flex-1 flex-col items-center gap-2"
                >
                  <span className="text-xs font-semibold tabular-nums text-emerald-300">
                    ₹{item.valueCr}Cr
                  </span>
                  <div className="flex h-24 w-full items-end justify-center">
                    <div
                      className="w-full max-w-[38px] rounded-t-lg bg-emerald-500/75 transition-all hover:bg-emerald-500"
                      style={{ height: `${hPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-[var(--text-secondary)]">
                    {item.month}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Structured Reports Tabs */}
      <div className="glass-panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-glass)] bg-[var(--bg-sidebar)] px-5 py-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#527BFF]" />
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Detailed Reports
            </h2>
          </div>

          <div className="inline-flex flex-wrap gap-1.5">
            {(
              [
                { key: "INVENTORY", label: "Inventory Report" },
                { key: "TOWER", label: "Tower-Wise Report" },
                { key: "BOOKING", label: "Booking Report" },
                { key: "BUYER", label: "Buyer Report" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveReport(tab.key)}
                className={`rounded-[10px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                  activeReport === tab.key
                    ? "bg-[#527BFF] text-white"
                    : "border border-[var(--border-glass)] bg-[var(--bg-glass)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          {activeReport === "INVENTORY" && (
            <table className="min-w-full divide-y divide-[var(--border-glass)] text-left text-sm">
              <thead className="bg-[var(--bg-sidebar)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <tr>
                  <th className="px-5 py-3">Project</th>
                  <th className="px-5 py-3">Location</th>
                  <th className="px-5 py-3 text-center">Towers</th>
                  <th className="px-5 py-3 text-center">Total</th>
                  <th className="px-5 py-3 text-center text-emerald-400">Available</th>
                  <th className="px-5 py-3 text-center text-amber-400">On Hold</th>
                  <th className="px-5 py-3 text-center text-rose-400">Booked</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-glass)]">
                {filteredProjects.map((p) => (
                  <tr key={p.id}>
                    <td className="px-5 py-3 font-semibold text-[var(--text-primary)]">
                      {p.name}
                    </td>
                    <td className="px-5 py-3 text-[var(--text-secondary)]">
                      {p.area}, {p.city}
                    </td>
                    <td className="px-5 py-3 text-center tabular-nums">{p.towerCount}</td>
                    <td className="px-5 py-3 text-center font-semibold tabular-nums">
                      {p.totalUnits}
                    </td>
                    <td className="px-5 py-3 text-center font-semibold tabular-nums text-emerald-400">
                      {p.availableUnits}
                    </td>
                    <td className="px-5 py-3 text-center font-semibold tabular-nums text-amber-400">
                      {p.onHoldUnits}
                    </td>
                    <td className="px-5 py-3 text-center font-semibold tabular-nums text-rose-400">
                      {p.bookedUnits}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeReport === "TOWER" && (
            <table className="min-w-full divide-y divide-[var(--border-glass)] text-left text-sm">
              <thead className="bg-[var(--bg-sidebar)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <tr>
                  <th className="px-5 py-3">Project</th>
                  <th className="px-5 py-3">Tower</th>
                  <th className="px-5 py-3 text-center">Floors</th>
                  <th className="px-5 py-3 text-center">Total</th>
                  <th className="px-5 py-3 text-center text-emerald-400">Available</th>
                  <th className="px-5 py-3 text-center text-amber-400">On Hold</th>
                  <th className="px-5 py-3 text-center text-rose-400">Booked</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-glass)]">
                {filteredTowers.map((t) => (
                  <tr key={t.towerId}>
                    <td className="px-5 py-3 font-medium">{t.projectName}</td>
                    <td className="px-5 py-3 font-semibold">
                      {t.towerName} ({t.towerCode})
                    </td>
                    <td className="px-5 py-3 text-center tabular-nums">{t.totalFloors}</td>
                    <td className="px-5 py-3 text-center font-semibold tabular-nums">
                      {t.totalUnits}
                    </td>
                    <td className="px-5 py-3 text-center font-semibold tabular-nums text-emerald-400">
                      {t.availableUnits}
                    </td>
                    <td className="px-5 py-3 text-center font-semibold tabular-nums text-amber-400">
                      {t.onHoldUnits}
                    </td>
                    <td className="px-5 py-3 text-center font-semibold tabular-nums text-rose-400">
                      {t.bookedUnits}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeReport === "BOOKING" && (
            <table className="min-w-full divide-y divide-[var(--border-glass)] text-left text-sm">
              <thead className="bg-[var(--bg-sidebar)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <tr>
                  <th className="px-5 py-3">Booking ID (Demo)</th>
                  <th className="px-5 py-3">Buyer</th>
                  <th className="px-5 py-3">Unit</th>
                  <th className="px-5 py-3">Amount</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-glass)]">
                {DEMO_BOOKINGS.map((b) => (
                  <tr key={b.id}>
                    <td className="px-5 py-3 font-mono text-xs text-[#527BFF]">{b.id}</td>
                    <td className="px-5 py-3 font-medium">{b.buyerName}</td>
                    <td className="px-5 py-3">
                      {b.towerName} · {b.unitNumber}
                    </td>
                    <td className="px-5 py-3 font-semibold tabular-nums">
                      {formatCompactCurrency(b.bookingAmount)}
                    </td>
                    <td className="px-5 py-3 tabular-nums text-[var(--text-secondary)]">
                      {formatDate(b.bookingDate)}
                    </td>
                    <td className="px-5 py-3">{b.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeReport === "BUYER" && (
            <table className="min-w-full divide-y divide-[var(--border-glass)] text-left text-sm">
              <thead className="bg-[var(--bg-sidebar)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <tr>
                  <th className="px-5 py-3">Buyer (Demo)</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Project</th>
                  <th className="px-5 py-3 text-center">Units on Hold</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-glass)]">
                {DEMO_BUYERS.map((buyer) => (
                  <tr key={buyer.id}>
                    <td className="px-5 py-3 font-semibold">{buyer.name}</td>
                    <td className="px-5 py-3 text-[var(--text-secondary)]">{buyer.email}</td>
                    <td className="px-5 py-3">{buyer.assignedProject}</td>
                    <td className="px-5 py-3 text-center tabular-nums">{buyer.unitsOnHold}</td>
                    <td className="px-5 py-3">{buyer.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
