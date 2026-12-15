"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  Eye,
  Search,
  X,
  XCircle,
} from "lucide-react";
import { useLivePolling } from "@/hooks/useLivePolling";
import { formatCompactCurrency, formatCurrency, formatDate } from "@/lib/format";
import type { ProjectSummary } from "@/types/inventory";

type LiveBookingStatus = "CONFIRMED" | "PENDING" | "CANCELLED";

interface LiveBookingRecord {
  id: string;
  unitId: string;
  buyerName: string;
  buyerEmail: string;
  projectName: string;
  towerName: string;
  towerCode: string;
  unitNumber: string;
  bhk: number;
  floor: number;
  carpetArea: number;
  bookingAmount: number;
  bookingDate: string;
  status: LiveBookingStatus;
  notes: string;
}

interface BookingSummary {
  total: number;
  confirmed: number;
  pending: number;
  cancelled: number;
}

const BOOKING_STATUS_META: Record<
  LiveBookingStatus,
  { label: string; badgeClass: string }
> = {
  CONFIRMED: {
    label: "Confirmed",
    badgeClass:
      "border-[#16866A]/30 bg-[#16866A]/12 text-[#16866A] dark:text-emerald-300",
  },
  PENDING: {
    label: "Pending Hold",
    badgeClass:
      "border-[#E8AC42]/40 bg-[#E8AC42]/15 text-[#A16B0B] dark:text-amber-300",
  },
  CANCELLED: {
    label: "Released",
    badgeClass:
      "border-[#F07859]/35 bg-[#F07859]/14 text-[#C24729] dark:text-[#F69B84]",
  },
};

export default function BuilderBookingsPage() {
  const [bookings, setBookings] = useState<LiveBookingRecord[]>([]);
  const [summary, setSummary] = useState<BookingSummary>({
    total: 0,
    confirmed: 0,
    pending: 0,
    cancelled: 0,
  });
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<LiveBookingStatus | "ALL">("ALL");
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);

  const loadBookings = useCallback(async (background = false) => {
    if (!background) setLoading(true);
    try {
      const [bRes, pRes] = await Promise.all([
        fetch("/api/builder/bookings", { cache: "no-store" }),
        fetch("/api/projects", { cache: "no-store" }),
      ]);
      const bJson = await bRes.json();
      const pJson = pRes.ok ? await pRes.json() : null;
      if (!bRes.ok) {
        if (!background) setError(bJson.error || "Failed to load bookings.");
        return;
      }
      setError(null);
      setBookings(bJson.bookings ?? []);
      if (bJson.summary) setSummary(bJson.summary);
      if (pJson?.projects) setProjects(pJson.projects);
    } catch {
      if (!background) setError("Network error while loading bookings.");
    } finally {
      if (!background) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings(false);
  }, [loadBookings]);

  useLivePolling(() => loadBookings(true), 10000);

  const selectedBooking = useMemo(
    () => bookings.find((b) => b.id === selectedBookingId) ?? null,
    [bookings, selectedBookingId]
  );

  useEffect(() => {
    if (!selectedBookingId) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setSelectedBookingId(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedBookingId]);

  const projectOptions = useMemo(() => {
    const set = new Set<string>();
    for (const p of projects) set.add(p.name);
    for (const b of bookings) set.add(b.projectName);
    return Array.from(set);
  }, [projects, bookings]);

  const filteredBookings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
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
  }, [bookings, search, projectFilter, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#16866A]">
            Allotment Ledger
          </p>
          <h1 className="mt-1 text-[28px] font-semibold tracking-tight text-[var(--text-primary)]">
            Bookings Management
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Live confirmed unit bookings, active 24h buyer holds, and released reservations from PostgreSQL.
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

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-[18px] border border-[#9B83D5]/30 bg-gradient-to-br from-[#9B83D5]/[0.12] via-[var(--bg-surface)] to-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between text-xs font-semibold text-[#7C5EC2]">
            <span>Total Records</span>
            <BookmarkCheck className="h-4 w-4 text-[#9B83D5]" />
          </div>
          <p className="mt-2.5 text-[28px] font-bold leading-none tabular-nums text-[var(--text-primary)]">
            {loading ? "—" : summary.total}
          </p>
        </div>

        <div className="rounded-[18px] border border-[#16866A]/25 bg-gradient-to-br from-[#16866A]/[0.12] via-[var(--bg-surface)] to-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between text-xs font-semibold text-[#16866A]">
            <span>Confirmed Bookings</span>
            <CheckCircle2 className="h-4 w-4 text-[#16866A]" />
          </div>
          <p className="mt-2.5 text-[28px] font-bold leading-none tabular-nums text-[var(--text-primary)]">
            {loading ? "—" : summary.confirmed}
          </p>
        </div>

        <div className="rounded-[18px] border border-[#E8AC42]/35 bg-gradient-to-br from-[#E8AC42]/[0.14] via-[var(--bg-surface)] to-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between text-xs font-semibold text-[#B47D11]">
            <span>Pending Holds</span>
            <Clock className="h-4 w-4 text-[#E8AC42]" />
          </div>
          <p className="mt-2.5 text-[28px] font-bold leading-none tabular-nums text-[var(--text-primary)]">
            {loading ? "—" : summary.pending}
          </p>
        </div>

        <div className="rounded-[18px] border border-[#F07859]/30 bg-gradient-to-br from-[#F07859]/[0.12] via-[var(--bg-surface)] to-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between text-xs font-semibold text-[#C84E2F]">
            <span>Released Holds</span>
            <XCircle className="h-4 w-4 text-[#F07859]" />
          </div>
          <p className="mt-2.5 text-[28px] font-bold leading-none tabular-nums text-[var(--text-primary)]">
            {loading ? "—" : summary.cancelled}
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
              setStatusFilter(e.target.value as LiveBookingStatus | "ALL")
            }
            aria-label="Filter bookings by status"
            className="glass-input w-auto min-w-[155px]"
          >
            <option value="ALL">All Statuses</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="PENDING">Pending Hold</option>
            <option value="CANCELLED">Released</option>
          </select>
        </div>
      </div>

      {/* Bookings Table */}
      <div className="glass-panel overflow-x-auto">
        <table className="min-w-full divide-y divide-[var(--border-glass)] text-left text-sm">
          <thead className="bg-[var(--bg-sidebar)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            <tr>
              <th className="px-4 py-3.5">Ref ID</th>
              <th className="px-4 py-3.5">Buyer / Source</th>
              <th className="px-4 py-3.5">Project</th>
              <th className="px-4 py-3.5">Tower</th>
              <th className="px-4 py-3.5">Unit Number</th>
              <th className="px-4 py-3.5">BHK</th>
              <th className="px-4 py-3.5">Unit Price</th>
              <th className="px-4 py-3.5">Date</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-glass)]">
            {loading ? (
              <tr>
                <td
                  colSpan={10}
                  className="px-5 py-10 text-center text-sm text-[var(--text-secondary)]"
                >
                  Loading live bookings &amp; holds...
                </td>
              </tr>
            ) : filteredBookings.length === 0 ? (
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
                    key={`${booking.id}-${booking.unitId}`}
                    className="transition-colors hover:bg-[var(--bg-glass-hover)]"
                  >
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#16866A]">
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
                        onClick={() => setSelectedBookingId(booking.id)}
                        className="inline-flex items-center gap-1.5 rounded-[10px] border border-[var(--border-glass-strong)] bg-[var(--bg-glass)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[#16866A] hover:bg-[#16866A]/15"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
          onClick={() => setSelectedBookingId(null)}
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
                    {selectedBooking.id}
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
                onClick={() => setSelectedBookingId(null)}
                aria-label="Close booking details"
                className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-glass-hover)] hover:text-[var(--text-primary)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-[12px] border border-[var(--border-glass)] bg-[var(--bg-glass)] p-3.5">
                  <p className="text-[var(--text-secondary)]">Buyer / Allocation</p>
                  <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                    {selectedBooking.buyerName}
                  </p>
                  <p className="mt-0.5 text-[var(--text-secondary)]">
                    {selectedBooking.buyerEmail}
                  </p>
                </div>

                <div className="rounded-[12px] border border-[var(--border-glass)] bg-[var(--bg-glass)] p-3.5">
                  <p className="text-[var(--text-secondary)]">Unit Details</p>
                  <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                    {selectedBooking.unitNumber} ({selectedBooking.bhk} BHK · Floor{" "}
                    {selectedBooking.floor})
                  </p>
                  <p className="mt-0.5 text-[var(--text-secondary)]">
                    {selectedBooking.carpetArea.toLocaleString("en-IN")} sq ft
                  </p>
                  <p className="font-semibold tabular-nums text-[#16866A]">
                    {formatCurrency(selectedBooking.bookingAmount)}
                  </p>
                </div>
              </div>

              <div className="rounded-[12px] border border-[var(--border-glass)] bg-[var(--bg-glass)] p-3.5 text-xs">
                <p className="font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Status Summary
                </p>
                <p className="mt-1.5 text-[var(--text-primary)]">
                  {selectedBooking.notes}
                </p>
                <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                  Recorded on {formatDate(selectedBooking.bookingDate)}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
