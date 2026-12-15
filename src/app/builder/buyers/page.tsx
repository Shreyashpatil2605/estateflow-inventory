"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookmarkCheck,
  Calendar,
  Eye,
  Info,
  Mail,
  Phone,
  Search,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import {
  DEMO_BUYERS,
  type DemoBuyerRecord,
  type DemoBuyerStatus,
} from "@/lib/demo-records";
import { formatDate } from "@/lib/format";
import type { ProjectSummary } from "@/types/inventory";

const BUYER_STATUS_STYLE: Record<
  DemoBuyerStatus,
  { label: string; badgeClass: string }
> = {
  HOLDING: {
    label: "Holding",
    badgeClass: "border-amber-500/30 bg-amber-500/12 text-amber-300",
  },
  ACTIVE: {
    label: "Active",
    badgeClass: "border-emerald-500/30 bg-emerald-500/12 text-emerald-300",
  },
  INACTIVE: {
    label: "Inactive",
    badgeClass: "border-white/[0.12] bg-white/[0.05] text-[#9298A5]",
  },
};

export default function BuilderBuyersPage() {
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [search, setSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<DemoBuyerStatus | "ALL">("ALL");
  const [selectedBuyer, setSelectedBuyer] = useState<DemoBuyerRecord | null>(null);

  useEffect(() => {
    fetch("/api/projects")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.projects) setProjects(json.projects);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedBuyer) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setSelectedBuyer(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedBuyer]);

  const projectOptions = useMemo(() => {
    const set = new Set<string>(DEMO_BUYERS.map((b) => b.assignedProject));
    for (const p of projects) set.add(p.name);
    return Array.from(set);
  }, [projects]);

  const filteredBuyers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return DEMO_BUYERS.filter((b) => {
      const matchesQuery =
        !q ||
        b.name.toLowerCase().includes(q) ||
        b.email.toLowerCase().includes(q);
      const matchesProject =
        projectFilter === "ALL" || b.assignedProject === projectFilter;
      const matchesStatus = statusFilter === "ALL" || b.status === statusFilter;
      return matchesQuery && matchesProject && matchesStatus;
    });
  }, [search, projectFilter, statusFilter]);

  const stats = useMemo(() => {
    const total = DEMO_BUYERS.length;
    const active = DEMO_BUYERS.filter((b) => b.status !== "INACTIVE").length;
    const withHolds = DEMO_BUYERS.filter((b) => b.unitsOnHold > 0).length;
    const thisMonth = DEMO_BUYERS.filter((b) => b.registeredThisMonth).length;
    return { total, active, withHolds, thisMonth };
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#527BFF]">
            Buyer CRM
          </p>
          <h1 className="mt-1 text-[28px] font-semibold tracking-tight text-[var(--text-primary)]">
            Buyers Directory
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Review registered buyers, active unit holds, and inquiry timelines across your developments.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-[#527BFF]/30 bg-[#527BFF]/10 px-3 py-1.5 text-xs font-semibold text-[#527BFF]">
          <Info className="h-3.5 w-3.5" />
          Isolated Demo Buyer Records
        </span>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
            <span>Total Buyers</span>
            <Users className="h-4 w-4 text-[#527BFF]" />
          </div>
          <p className="mt-2.5 text-[28px] font-semibold leading-none tabular-nums text-[var(--text-primary)]">
            {stats.total}
          </p>
        </div>

        <div className="rounded-[18px] border border-emerald-500/25 bg-emerald-500/[0.07] p-5 backdrop-blur-md">
          <div className="flex items-center justify-between text-xs font-medium text-emerald-300">
            <span>Active Buyers</span>
            <UserCheck className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2.5 text-[28px] font-semibold leading-none tabular-nums text-[var(--text-primary)]">
            {stats.active}
          </p>
        </div>

        <div className="rounded-[18px] border border-amber-500/25 bg-amber-500/[0.07] p-5 backdrop-blur-md">
          <div className="flex items-center justify-between text-xs font-medium text-amber-300">
            <span>Buyers with Active Holds</span>
            <BookmarkCheck className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2.5 text-[28px] font-semibold leading-none tabular-nums text-[var(--text-primary)]">
            {stats.withHolds}
          </p>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
            <span>Registered This Month</span>
            <Calendar className="h-4 w-4 text-[#527BFF]" />
          </div>
          <p className="mt-2.5 text-[28px] font-semibold leading-none tabular-nums text-[var(--text-primary)]">
            {stats.thisMonth}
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
            aria-label="Filter by project"
            className="glass-input w-auto min-w-[190px]"
          >
            <option value="ALL">All Projects</option>
            {projectOptions.map((proj) => (
              <option key={proj} value={proj}>
                {proj}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as DemoBuyerStatus | "ALL")
            }
            aria-label="Filter by buyer status"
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
              <th className="px-5 py-3.5">Phone</th>
              <th className="px-5 py-3.5">Assigned Project</th>
              <th className="px-5 py-3.5 text-center">Units on Hold</th>
              <th className="px-5 py-3.5">Registration Date</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-glass)]">
            {filteredBuyers.length === 0 ? (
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
                    className="transition-colors hover:bg-[var(--bg-glass)]"
                  >
                    <td className="px-5 py-3.5 font-semibold text-[var(--text-primary)]">
                      {buyer.name}
                    </td>
                    <td className="px-5 py-3.5 text-[var(--text-secondary)]">
                      {buyer.email}
                    </td>
                    <td className="px-5 py-3.5 tabular-nums text-[var(--text-secondary)]">
                      {buyer.phone}
                    </td>
                    <td className="px-5 py-3.5 text-[var(--text-primary)]">
                      {buyer.assignedProject}
                    </td>
                    <td className="px-5 py-3.5 text-center font-semibold tabular-nums text-[var(--text-primary)]">
                      {buyer.unitsOnHold}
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
                        onClick={() => setSelectedBuyer(buyer)}
                        className="inline-flex items-center gap-1.5 rounded-[10px] border border-[var(--border-glass-strong)] bg-[var(--bg-glass)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[#527BFF] hover:bg-[#527BFF]/15"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setSelectedBuyer(null)}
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
                  <span className="rounded-md border border-[#527BFF]/30 bg-[#527BFF]/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-[#527BFF]">
                    Demo Profile
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {selectedBuyer.assignedProject} · Registered{" "}
                  {formatDate(selectedBuyer.registrationDate)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBuyer(null)}
                aria-label="Close buyer details"
                className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-glass-hover)] hover:text-[var(--text-primary)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-[12px] border border-[var(--border-glass)] bg-[var(--bg-glass)] p-3 text-xs">
                  <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                    <Mail className="h-3.5 w-3.5 text-[#527BFF]" />
                    Email
                  </span>
                  <p className="mt-1 font-medium text-[var(--text-primary)]">
                    {selectedBuyer.email}
                  </p>
                </div>
                <div className="rounded-[12px] border border-[var(--border-glass)] bg-[var(--bg-glass)] p-3 text-xs">
                  <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                    <Phone className="h-3.5 w-3.5 text-[#527BFF]" />
                    Phone
                  </span>
                  <p className="mt-1 font-medium tabular-nums text-[var(--text-primary)]">
                    {selectedBuyer.phone}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Unit Hold History
                </h4>
                <div className="mt-2 space-y-2">
                  {selectedBuyer.holdHistory.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between rounded-[12px] border border-[var(--border-glass)] bg-[var(--bg-glass)] px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-[var(--text-primary)]">
                          {item.unitNumber}
                        </span>{" "}
                        <span className="text-[var(--text-secondary)]">
                          · {item.tower}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-medium text-[#527BFF]">
                          {item.outcome}
                        </span>
                        <span className="ml-2 text-[var(--text-secondary)]">
                          {formatDate(item.date)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Recent Activity
                </h4>
                <ul className="mt-2 space-y-2 text-xs">
                  {selectedBuyer.activity.map((act, idx) => (
                    <li
                      key={idx}
                      className="flex items-start justify-between gap-3 rounded-[10px] border border-[var(--border-glass)] px-3 py-2"
                    >
                      <span className="text-[var(--text-primary)]">{act.action}</span>
                      <span className="shrink-0 tabular-nums text-[var(--text-secondary)]">
                        {formatDate(act.date)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
