"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  BookmarkCheck,
  BookmarkMinus,
  Building2,
  Clock,
  MapPin,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import {
  formatCurrency,
  formatDate,
  formatFacing,
} from "@/lib/format";
import type { BuyerHoldItem } from "@/types/inventory";

function getHoldCountdown(expiresAtIso: string, nowMs: number | null) {
  if (nowMs === null) {
    return { label: "24h Hold", expired: false, urgent: false };
  }
  const diffMs = new Date(expiresAtIso).getTime() - nowMs;
  if (diffMs <= 0) {
    return { label: "Expired — releasing...", expired: true, urgent: true };
  }
  const totalSeconds = Math.floor(diffMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return {
    label: `Expires in ${hours}h ${String(minutes).padStart(2, "0")}m ${String(seconds).padStart(2, "0")}s`,
    expired: false,
    urgent: diffMs < 2 * 60 * 60 * 1000,
  };
}

export default function MyHoldsPage() {
  const router = useRouter();
  const [holds, setHolds] = useState<BuyerHoldItem[]>([]);
  const [maxAllowed, setMaxAllowed] = useState(2);
  const [loading, setLoading] = useState(true);
  const [releasingId, setReleasingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const autoReleasingRef = useRef(false);

  const loadHolds = useCallback(async (fromExpiration = false) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/my-holds");
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to load your holds.");
        return;
      }
      setHolds(json.holds);
      setMaxAllowed(json.maxAllowed ?? 2);
      if (json.expiredReleasedCount > 0 || fromExpiration) {
        setSuccess(
          "An expired hold was automatically released and returned to Available."
        );
        router.refresh();
      }
      window.dispatchEvent(
        new CustomEvent("estateflow:holds-updated", {
          detail: json.activeCount ?? json.holds?.length ?? 0,
        })
      );
    } catch {
      setError("Network error while loading your held units.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadHolds();
  }, [loadHolds]);

  useEffect(() => {
    setNowMs(Date.now());
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (nowMs === null || loading || autoReleasingRef.current) return;
    const hasExpired = holds.some(
      (h) => new Date(h.expiresAt).getTime() <= nowMs
    );
    if (!hasExpired) return;

    autoReleasingRef.current = true;
    loadHolds(true).finally(() => {
      autoReleasingRef.current = false;
    });
  }, [nowMs, holds, loading, loadHolds]);

  async function handleRelease(unitId: string, unitNumber: string) {
    setReleasingId(unitId);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/units/${unitId}/release`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to release hold.");
        return;
      }
      setSuccess(`Hold on unit ${unitNumber} released. It is now available.`);
      window.dispatchEvent(
        new CustomEvent("estateflow:holds-updated", {
          detail: Math.max(0, holds.length - 1),
        })
      );
      await loadHolds();
      router.refresh();
    } catch {
      setError("Network error while releasing hold.");
    } finally {
      setReleasingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="glass-panel flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#527BFF]">
            Buyer Reservations
          </p>
          <h1 className="mt-1 text-[28px] font-semibold tracking-tight text-[#F5F6F8]">
            My Held Units
          </h1>
          <p className="mt-1 text-sm text-[#9298A5]">
            You can reserve up to {maxAllowed} available units simultaneously while finalizing your booking decision.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-[14px] border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-center">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              Active Holds
            </span>
            <span className="text-lg font-semibold tabular-nums text-[#F5F6F8]">
              {holds.length} / {maxAllowed}
            </span>
          </div>
          <Link
            href="/buyer"
            className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#527BFF] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4169F0]"
          >
            Browse Projects
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-[14px] border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2 rounded-[14px] border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, idx) => (
            <div
              key={idx}
              className="h-64 animate-pulse rounded-[20px] border border-white/[0.08] bg-white/[0.04]"
            />
          ))}
        </div>
      ) : holds.length === 0 ? (
        <div className="rounded-[20px] border border-dashed border-white/[0.14] bg-white/[0.03] p-12 text-center">
          <BookmarkCheck className="mx-auto h-10 w-10 text-[#9298A5]" />
          <h2 className="mt-3 text-base font-semibold text-[#F5F6F8]">
            You have no units on hold
          </h2>
          <p className="mt-1 text-sm text-[#9298A5]">
            Explore projects and click any green Available unit to place a hold.
          </p>
          <Link
            href="/buyer"
            className="mt-4 inline-flex items-center gap-1.5 rounded-[12px] bg-[#527BFF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4169F0]"
          >
            Explore Projects
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {holds.map((hold) => {
            const countdown = getHoldCountdown(hold.expiresAt, nowMs);
            return (
            <div
              key={hold.id}
              className="flex flex-col justify-between rounded-[20px] border border-white/[0.09] bg-[#121419]/90 p-6 backdrop-blur-md transition-colors hover:border-white/[0.18]"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-xl font-semibold text-[#F5F6F8]">
                        Unit {hold.unit.unitNumber}
                      </h2>
                      <StatusBadge status={hold.unit.status} />
                    </div>
                    <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-[#F5F6F8]/90">
                      <Building2 className="h-4 w-4 text-[#527BFF]" />
                      {hold.project.name} · {hold.tower.name}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#9298A5]">
                      <MapPin className="h-3.5 w-3.5 text-[#9298A5]/70" />
                      {hold.project.area}, {hold.project.city}
                    </p>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold tabular-nums ${
                      countdown.urgent
                        ? "border-rose-500/35 bg-rose-500/15 text-rose-300"
                        : "border-amber-500/30 bg-amber-500/12 text-amber-300"
                    }`}
                    title={`Expires on ${formatDate(hold.expiresAt)}`}
                  >
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    {countdown.label}
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3 rounded-[14px] border border-white/[0.07] bg-white/[0.03] p-4 text-xs sm:grid-cols-4">
                  <div>
                    <span className="block text-[#9298A5]">Configuration</span>
                    <span className="mt-0.5 block text-sm font-semibold text-[#F5F6F8]">
                      {hold.unit.bhk} BHK
                    </span>
                  </div>
                  <div>
                    <span className="block text-[#9298A5]">Floor</span>
                    <span className="mt-0.5 block text-sm font-semibold text-[#F5F6F8]">
                      Floor {hold.unit.floor}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[#9298A5]">Carpet Area</span>
                    <span className="mt-0.5 block text-sm font-semibold tabular-nums text-[#F5F6F8]">
                      {hold.unit.carpetArea.toLocaleString("en-IN")} sq ft
                    </span>
                  </div>
                  <div>
                    <span className="block text-[#9298A5]">Facing</span>
                    <span className="mt-0.5 block text-sm font-semibold text-[#F5F6F8]">
                      {formatFacing(hold.unit.facing)}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between rounded-[14px] border border-[#527BFF]/30 bg-[#527BFF]/10 px-4 py-3">
                  <div>
                    <span className="block text-[11px] font-semibold uppercase text-[#8da9ff]">
                      Unit Price
                    </span>
                    <span className="text-lg font-semibold tabular-nums text-[#F5F6F8]">
                      {formatCurrency(hold.unit.price)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="block text-[11px] font-medium text-[#9298A5]">
                      Rate per sq ft
                    </span>
                    <span className="text-sm font-semibold tabular-nums text-[#8da9ff]">
                      ₹{hold.unit.pricePerSqFt.toLocaleString("en-IN")} / sq ft
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
                <span className="text-xs text-[#9298A5]">
                  Held on {formatDate(hold.heldAt)}
                </span>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/buyer/projects/${hold.project.id}`}
                    className="rounded-[11px] border border-white/[0.1] bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-[#F5F6F8] hover:bg-white/[0.08]"
                  >
                    View Project
                  </Link>
                  <button
                    type="button"
                    disabled={releasingId === hold.unit.id}
                    onClick={() =>
                      handleRelease(hold.unit.id, hold.unit.unitNumber)
                    }
                    className="inline-flex items-center gap-1.5 rounded-[11px] border border-amber-500/35 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-500/25 disabled:opacity-50"
                  >
                    <BookmarkMinus className="h-3.5 w-3.5" />
                    {releasingId === hold.unit.id
                      ? "Releasing..."
                      : "Release Hold"}
                  </button>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
