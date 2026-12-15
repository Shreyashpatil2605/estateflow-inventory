"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BookmarkCheck,
  Calendar,
  Eye,
  Mail,
  Search,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useLivePolling } from "@/hooks/useLivePolling";
import { formatCompactCurrency, formatDate } from "@/lib/format";
import type { ProjectSummary } from "@/types/inventory";

type LiveBuyerStatus = "HOLDING" | "ACTIVE" | "INACTIVE";

interface BuyerHoldHistoryItem {
  id: string;
  unitNumber: string;
  bhk: number;
  price: number;
  projectName: string;
  towerName: string;
  status: string;
  heldAt: string;
  expiresAt: string;
  releasedAt: string | null;
}

interface LiveBuyerRecord {
  id: string;
  name: string;
  email: string;
  assignedProject: string;
  unitsOnHold: number;
  totalHoldsPlaced: number;
  registrationDate: string;
  status: LiveBuyerStatus;
  holdHistory: BuyerHoldHistoryItem[];
}

interface BuyerStats {
  total: number;
  active: number;
  withHolds: number;
  registeredThisMonth: number;
}

const BUYER_STATUS_STYLE: Record<
  LiveBuyerStatus,
  { label: string; badgeClass: string }
> = {
  HOLDING: {
    label: "Holding",
    badgeClass: "border-[#E8AC42]/40 bg-[#E8AC42]/15 text-[#A16B0B] dark:text-amber-300",
  },
  ACTIVE: {
    label: "Active",
    badgeClass: "border-[#16866A]/30 bg-[#16866A]/12 text-[#16866A] dark:text-emerald-300",
  },
  INACTIVE: {
    label: "Inactive",
    badgeClass: "border-[var(--border-glass-strong)] bg-[var(--bg-glass)] text-[var(--text-secondary)]",
  },
};

export default function BuilderBuyersPage() {
  const [buyers, setBuyers] = useState<LiveBuyerRecord[]>([]);
  const [stats, setStats] = useState<BuyerStats>({
    total: 0,
    active: 0,
    withHolds: 0,
    registeredThisMonth: 0,
  });
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<LiveBuyerStatus | "ALL">("ALL");
  const [selectedBuyerId, setSelectedBuyerId] = useState<string | null>(null);

  const loadBuyers = useCallback(async (background = false) => {
    if (!background) setLoading(true);
    try {
      const [bRes, pRes] = await Promise.all([
        fetch("/api/builder/buyers", { cache: "no-store" }),
        fetch("/api/projects", { cache: "no-store" }),
      ]);
      const bJson = await bRes.json();
      const pJson = pRes.ok ? await pRes.json() : null;
      if (!bRes.ok) {
        if (!background) setError(bJson.error || "Failed to load buyers.");
        return;
      }
      setError(null);
      setBuyers(bJson.buyers ?? []);
      if (bJson.stats) setStats(bJson.stats);
      if (pJson?.projects) setProjects(pJson.projects);
    } catch {
      if (!background) setError("Network error while loading buyers.");
    } finally {
      if (!background) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBuyers(false);
  }, [loadBuyers]);

  useLivePolling(() => loadBuyers(true), 10000);

  const selectedBuyer = useMemo(
    () => buyers.find((b) => b.id === selectedBuyerId) ?? null,
    [buyers, selectedBuyerId]
  );

  useEffect(() => {
    if (!selectedBuyerId) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setSelectedBuyerId(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedBuyerId]);

  const projectOptions = useMemo(() => {
    const set = new Set<string>();
    for (const p of projects) set.add(p.name);
    for (const b of buyers) {
      if (b.assignedProject && b.assignedProject !== "No Project Yet") {
        set.add(b.assignedProject);
      }
    }
    return Array.from(set);
  }, [projects, buyers]);

  const filteredBuyers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return buyers.filter((b) => {
      const matchesQuery =
        !q ||
        b.name.toLowerCase().includes(q) ||
        b.email.toLowerCase().includes(q);
      const matchesProject =
        projectFilter === "ALL" || b.assignedProject === projectFilter;
      const matchesStatus = statusFilter === "ALL" || b.status === statusFilter;
      return matchesQuery && matchesProject && matchesStatus;
    });
  }, [buyers, search, projectFilter, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#16866A]">
            Buyer CRM
          </p>
          <h1 className="mt-1 text-[28px] font-semibold tracking-tight text-[var(--text-primary)]">
            Buyers Directory
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Live registered buyers, active unit holds, and hold histories synced from PostgreSQL.
          </p>
        </div>

        <span className="inline-flex items-center gap-2 self-start rounded-full border border-[#16866A]/30 bg-[#16866A]/10 px-3 py-1.5 text-xs font-semibold text-[#16866A]">
          <span className="h-2 w-2 rounded-full bg-[#16866A] motion-safe:animate-pulse" />
          Live · Auto-sync
        </span>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-[14px] border border-[#F07859]/35 bg-[#F07859]/12 p-4 text-sm text-[#C84E2F] dark:text-[#F69B84]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-[18px] border border-[#16866A]/20 bg-gradient-to-br from-[#16866A]/[0.08] via-[var(--bg-surface)] to-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between text-xs font-semibold text-[#16866A]">
            <span>Total Buyers</span>
            <Users className="h-4 w-4 text-[#16866A]" />
          </div>
          <p className="mt-2.5 text-[28px] font-bold leading-none tabular-nums text-[var(--text-primary)]">
            {loading ? "—" : stats.total}
          </p>
        </div>

        <div className="rounded-[18px] border border-[#16866A]/25 bg-gradient-to-br from-[#16866A]/[0.12] via-[var(--bg-surface)] to-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between text-xs font-semibold text-[#16866A]">
            <span>Active Buyers</span>
            <UserCheck className="h-4 w-4 text-[#16866A]" />
          </div>
          <p className="mt-2.5 text-[28px] font-bold leading-none tabular-nums text-[var(--text-primary)]">
            {loading ? "—" : stats.active}
          </p>
        </div>

        <div className="rounded-[18px] border border-[#E8AC42]/35 bg-gradient-to-br from-[#E8AC42]/[0.14] via-[var(--bg-surface)] to-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between text-xs font-semibold text-[#B47D11]">
            <span>Buyers with Active Holds</span>
            <BookmarkCheck className="h-4 w-4 text-[#E8AC42]" />
          </div>
          <p className="mt-2.5 text-[28px] font-bold leading-none tabular-nums text-[var(--text-primary)]">
            {loading ? "—" : stats.withHolds}
          </p>
        </div>

        <div className="rounded-[18px] border border-[#9B83D5]/30 bg-gradient-to-br from-[#9B83D5]/[0.12] via-[var(--bg-surface)] to-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between text-xs font-semibold text-[#7C5EC2]">
            <span>Registered This Month</span>
            <Calendar className="h-4 w-4 text-[#9B83D5]" />
          </div>
          <p className="mt-2.5 text-[28px] font-bold leading-none tabular-nums text-[var(--text-primary)]">
            {loading ? "—" : stats.registeredThisMonth}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-panel flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 md:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by buyer name or email..."
            aria-label="Search buyers"
            className="glass-input pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            aria-label="Filter buyers by project"
            className="glass-input w-auto min-w-[180px]"
          >
            <option value="ALL">All Projects</option>
            {projectOptions.map((project) => (
              <option key={project} value={project}>
                {project}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as LiveBuyerStatus | "ALL")
            }
            aria-label="Filter buyers by status"
            className="glass-input w-auto min-w-[150px]"
          >
            <option value="ALL">All Statuses</option>
            <option value="HOLDING">Holding</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>
      </div>

      {/* Buyers Table */}
      <div className="glass-panel overflow-x-auto">
        <table className="min-w-full divide-y divide-[var(--border-glass)] text-left text-sm">
          <thead className="bg-[var(--bg-sidebar)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            <tr>
              <th className="px-5 py-3.5">Buyer Name</th>
              <th className="px-5 py-3.5">Email</th>
              <th className="px-5 py-3.5">Latest Project</th>
              <th className="px-5 py-3.5 text-center">Active Holds</th>
              <th className="px-5 py-3.5 text-center">Total Holds</th>
              <th className="px-5 py-3.5">Registered</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-glass)]">
            {loading ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-5 py-10 text-center text-sm text-[var(--text-secondary)]"
                >
                  Loading live buyer records...
                </td>
              </tr>
            ) : filteredBuyers.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-5 py-10 text-center text-sm text-[var(--text-secondary)]"
                >
                  No buyers match your current search or filter criteria.
                </td>
              </tr>
            ) : (
              filteredBuyers.map((buyer) => {
                const statusMeta = BUYER_STATUS_STYLE[buyer.status];
                return (
                  <tr
                    key={buyer.id}
                    className="transition-colors hover:bg-[var(--bg-glass-hover)]"
                  >
                    <td className="px-5 py-3.5 font-semibold text-[var(--text-primary)]">
                      {buyer.name}
                    </td>
                    <td className="px-5 py-3.5 text-[var(--text-secondary)]">
                      {buyer.email}
                    </td>
                    <td className="px-5 py-3.5 text-[var(--text-primary)]">
                      {buyer.assignedProject}
                    </td>
                    <td className="px-5 py-3.5 text-center font-semibold tabular-nums text-[var(--text-primary)]">
                      {buyer.unitsOnHold}
                    </td>
                    <td className="px-5 py-3.5 text-center tabular-nums text-[var(--text-secondary)]">
                      {buyer.totalHoldsPlaced}
                    </td>
                    <td className="px-5 py-3.5 tabular-nums text-[var(--text-secondary)]">
                      {formatDate(buyer.registrationDate)}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.badgeClass}`}
                      >
                        {statusMeta.label}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedBuyerId(buyer.id)}
                        className="inline-flex items-center gap-1.5 rounded-[10px] border border-[var(--border-glass-strong)] bg-[var(--bg-glass)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[#16866A] hover:bg-[#16866A]/15"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Buyer Details Modal */}
      {selectedBuyer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          onClick={() => setSelectedBuyerId(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="buyer-detail-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-[20px] border border-[var(--border-glass-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-[var(--border-glass)] bg-[var(--bg-sidebar)] px-6 py-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 id="buyer-detail-title" className="text-lg font-semibold">
                    {selectedBuyer.name}
                  </h3>
                  <span className="rounded-md border border-[#16866A]/30 bg-[#16866A]/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-[#16866A]">
                    Verified Buyer
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {selectedBuyer.assignedProject} · Registered{" "}
                  {formatDate(selectedBuyer.registrationDate)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBuyerId(null)}
                aria-label="Close buyer details"
                className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-glass-hover)] hover:text-[var(--text-primary)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div className="rounded-[12px] border border-[var(--border-glass)] bg-[var(--bg-glass)] p-3 text-xs">
                <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                  <Mail className="h-3.5 w-3.5 text-[#16866A]" />
                  Email Address
                </span>
                <p className="mt-1 font-medium text-[var(--text-primary)]">
                  {selectedBuyer.email}
                </p>
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Unit Hold History ({selectedBuyer.holdHistory.length})
                </h4>
                {selectedBuyer.holdHistory.length === 0 ? (
                  <p className="mt-2 rounded-[12px] border border-dashed border-[var(--border-glass)] p-4 text-center text-xs text-[var(--text-secondary)]">
                    No unit holds placed by this buyer yet.
                  </p>
                ) : (
                  <div className="mt-2 max-h-60 space-y-2 overflow-y-auto pr-1">
                    {selectedBuyer.holdHistory.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between rounded-[12px] border border-[var(--border-glass)] bg-[var(--bg-glass)] px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-[var(--text-primary)]">
                            {item.unitNumber} ({item.bhk} BHK)
                          </span>
                          <span className="block text-[11px] text-[var(--text-secondary)]">
                            {item.projectName} · {item.towerName} ·{" "}
                            {formatCompactCurrency(item.price)}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="font-semibold text-[#16866A]">
                            {item.status}
                          </span>
                          <span className="block text-[11px] text-[var(--text-secondary)]">
                            {formatDate(item.heldAt)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
