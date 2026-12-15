"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookmarkCheck,
  CheckCircle2,
  Clock,
  Eye,
  Info,
  Search,
  X,
  XCircle,
} from "lucide-react";
import {
  DEMO_BOOKINGS,
  type DemoBookingRecord,
  type DemoBookingStatus,
} from "@/lib/demo-records";
import { formatCompactCurrency, formatCurrency, formatDate } from "@/lib/format";
import type { ProjectSummary } from "@/types/inventory";

const BOOKING_STATUS_META: Record<
  DemoBookingStatus,
  { label: string; badgeClass: string }
> = {
  CONFIRMED: {
    label: "Confirmed",
    badgeClass: "border-emerald-500/30 bg-emerald-500/12 text-emerald-300",
  },
  PENDING: {
    label: "Pending",
    badgeClass: "border-amber-500/30 bg-amber-500/12 text-amber-300",
  },
  CANCELLED: {
    label: "Cancelled",
    badgeClass: "border-rose-500/30 bg-rose-500/12 text-rose-300",
  },
};

export default function BuilderBookingsPage() {
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [search, setSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<DemoBookingStatus | "ALL">("ALL");
  const [selectedBooking, setSelectedBooking] = useState<DemoBookingRecord | null>(
    null
  );

  useEffect(() => {
    fetch("/api/projects")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.projects) setProjects(json.projects);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedBooking) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setSelectedBooking(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedBooking]);

  const projectOptions = useMemo(() => {
    const set = new Set<string>(DEMO_BOOKINGS.map((b) => b.projectName));
    for (const p of projects) set.add(p.name);
    return Array.from(set);
  }, [projects]);

  const filteredBookings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return DEMO_BOOKINGS.filter((b) => {
      const matchesQuery =
        !q ||
        b.id.toLowerCase().includes(q) ||
        b.buyerName.toLowerCase().includes(q) ||
        b.unitNumber.toLowerCase().includes(q);
      const matchesProject =
        projectFilter === "ALL" || b.projectName === projectFilter;
      const matchesStatus = statusFilter === "ALL" || b.status === statusFilter;
      return matchesQuery && matchesProject && matchesStatus;
    });
  }, [search, projectFilter, statusFilter]);

  const summary = useMemo(() => {
    return {
      total: DEMO_BOOKINGS.length,
      confirmed: DEMO_BOOKINGS.filter((b) => b.status === "CONFIRMED").length,
      pending: DEMO_BOOKINGS.filter((b) => b.status === "PENDING").length,
      cancelled: DEMO_BOOKINGS.filter((b) => b.status === "CANCELLED").length,
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#527BFF]">
            Allotment Ledger
          </p>
          <h1 className="mt-1 text-[28px] font-semibold tracking-tight text-[var(--text-primary)]">
            Bookings Management
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Track confirmed allotments, pending hold conversions, and cancelled reservations.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-[#527BFF]/30 bg-[#527BFF]/10 px-3 py-1.5 text-xs font-semibold text-[#527BFF]">
          <Info className="h-3.5 w-3.5" />
          Isolated Demo Booking Records
        </span>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
            <span>Total Bookings</span>
            <BookmarkCheck className="h-4 w-4 text-[#527BFF]" />
          </div>
          <p className="mt-2.5 text-[28px] font-semibold leading-none tabular-nums text-[var(--text-primary)]">
            {summary.total}
          </p>
        </div>

        <div className="rounded-[18px] border border-emerald-500/25 bg-emerald-500/[0.07] p-5 backdrop-blur-md">
          <div className="flex items-center justify-between text-xs font-medium text-emerald-300">
            <span>Confirmed Bookings</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2.5 text-[28px] font-semibold leading-none tabular-nums text-[var(--text-primary)]">
            {summary.confirmed}
          </p>
        </div>

        <div className="rounded-[18px] border border-amber-500/25 bg-amber-500/[0.07] p-5 backdrop-blur-md">
          <div className="flex items-center justify-between text-xs font-medium text-amber-300">
            <span>Pending Bookings</span>
            <Clock className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2.5 text-[28px] font-semibold leading-none tabular-nums text-[var(--text-primary)]">
            {summary.pending}
          </p>
        </div>

        <div className="rounded-[18px] border border-rose-500/25 bg-rose-500/[0.07] p-5 backdrop-blur-md">
          <div className="flex items-center justify-between text-xs font-medium text-rose-300">
            <span>Cancelled Bookings</span>
            <XCircle className="h-4 w-4 text-rose-400" />
          </div>
          <p className="mt-2.5 text-[28px] font-semibold leading-none tabular-nums text-[var(--text-primary)]">
            {summary.cancelled}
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
            placeholder="Search booking ID, buyer, or unit..."
            aria-label="Search bookings"
            className="glass-input pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            aria-label="Filter bookings by project"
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
              setStatusFilter(e.target.value as DemoBookingStatus | "ALL")
            }
            aria-label="Filter bookings by status"
            className="glass-input w-auto min-w-[155px]"
          >
            <option value="ALL">All Statuses</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="PENDING">Pending</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Bookings Table */}
      <div className="glass-panel overflow-x-auto">
        <table className="min-w-full divide-y divide-[var(--border-glass)] text-left text-sm">
          <thead className="bg-[var(--bg-sidebar)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            <tr>
              <th className="px-4 py-3.5">Booking ID</th>
              <th className="px-4 py-3.5">Buyer</th>
              <th className="px-4 py-3.5">Project</th>
              <th className="px-4 py-3.5">Tower</th>
              <th className="px-4 py-3.5">Unit Number</th>
              <th className="px-4 py-3.5">BHK</th>
              <th className="px-4 py-3.5">Booking Amount</th>
              <th className="px-4 py-3.5">Booking Date</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-glass)]">
            {filteredBookings.length === 0 ? (
              <tr>
                <td
                  colSpan={10}
                  className="px-5 py-10 text-center text-sm text-[var(--text-secondary)]"
                >
                  No bookings match your search or filters.
                </td>
              </tr>
            ) : (
              filteredBookings.map((booking) => {
                const statusMeta = BOOKING_STATUS_META[booking.status];
                return (
                  <tr
                    key={booking.id}
                    className="transition-colors hover:bg-[var(--bg-glass)]"
                  >
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#527BFF]">
                      {booking.id}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-[var(--text-primary)]">
                      {booking.buyerName}
                    </td>
                    <td className="px-4 py-3.5 text-[var(--text-secondary)]">
                      {booking.projectName}
                    </td>
                    <td className="px-4 py-3.5 text-[var(--text-secondary)]">
                      {booking.towerName}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-[var(--text-primary)]">
                      {booking.unitNumber}
                    </td>
                    <td className="px-4 py-3.5 text-[var(--text-secondary)]">
                      {booking.bhk} BHK
                    </td>
                    <td className="px-4 py-3.5 font-semibold tabular-nums text-[var(--text-primary)]">
                      {formatCompactCurrency(booking.bookingAmount)}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums text-[var(--text-secondary)]">
                      {formatDate(booking.bookingDate)}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.badgeClass}`}
                      >
                        {statusMeta.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedBooking(booking)}
                        className="inline-flex items-center gap-1.5 rounded-[10px] border border-[var(--border-glass-strong)] bg-[var(--bg-glass)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[#527BFF] hover:bg-[#527BFF]/15"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Details
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Booking Details Modal */}
      {selectedBooking && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setSelectedBooking(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-detail-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-[20px] border border-[var(--border-glass-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-[var(--border-glass)] bg-[var(--bg-sidebar)] px-6 py-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 id="booking-detail-title" className="text-lg font-semibold">
                    Booking {selectedBooking.id}
                  </h3>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      BOOKING_STATUS_META[selectedBooking.status].badgeClass
                    }`}
                  >
                    {BOOKING_STATUS_META[selectedBooking.status].label}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {selectedBooking.projectName} · {selectedBooking.towerName} · Unit{" "}
                  {selectedBooking.unitNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                aria-label="Close booking details"
                className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-glass-hover)] hover:text-[var(--text-primary)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-[12px] border border-[var(--border-glass)] bg-[var(--bg-glass)] p-3.5">
                  <p className="text-[var(--text-secondary)]">Buyer Details</p>
                  <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                    {selectedBooking.buyerName}
                  </p>
                  <p className="mt-0.5 text-[var(--text-secondary)]">
                    {selectedBooking.buyerEmail}
                  </p>
                  <p className="text-[var(--text-secondary)]">
                    {selectedBooking.buyerPhone}
                  </p>
                </div>

                <div className="rounded-[12px] border border-[var(--border-glass)] bg-[var(--bg-glass)] p-3.5">
                  <p className="text-[var(--text-secondary)]">Unit Details</p>
                  <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                    {selectedBooking.unitNumber} ({selectedBooking.bhk} BHK)
                  </p>
                  <p className="mt-0.5 text-[var(--text-secondary)]">
                    {selectedBooking.carpetArea.toLocaleString("en-IN")} sq ft
                  </p>
                  <p className="font-semibold tabular-nums text-[#527BFF]">
                    {formatCurrency(selectedBooking.bookingAmount)}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Booking History
                </h4>
                <div className="mt-2 space-y-2">
                  {selectedBooking.history.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-start justify-between gap-3 rounded-[12px] border border-[var(--border-glass)] bg-[var(--bg-glass)] px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-medium text-[var(--text-primary)]">
                          {item.event}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                          By {item.actor}
                        </p>
                      </div>
                      <span className="shrink-0 tabular-nums text-[var(--text-secondary)]">
                        {formatDate(item.date)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
