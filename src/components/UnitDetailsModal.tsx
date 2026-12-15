"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  Building,
  Compass,
  IndianRupee,
  Layers,
  Maximize2,
  X,
  BookmarkPlus,
  BookmarkMinus,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import {
  calculatePricePerSqFt,
  formatCurrency,
  formatDate,
  formatFacing,
} from "@/lib/format";
import type { Facing, UnitItem, UnitStatus } from "@/types/inventory";

const FACING_OPTIONS: Facing[] = [
  "NORTH",
  "SOUTH",
  "EAST",
  "WEST",
  "NORTH_EAST",
  "NORTH_WEST",
  "SOUTH_EAST",
  "SOUTH_WEST",
];

interface UnitDetailsModalProps {
  unit: UnitItem | null;
  towerName: string;
  projectName: string;
  mode: "BUILDER" | "BUYER";
  activeHoldsCount?: number;
  maxHolds?: number;
  onClose: () => void;
  onUpdated: () => Promise<void> | void;
}

export function UnitDetailsModal({
  unit,
  towerName,
  projectName,
  mode,
  activeHoldsCount = 0,
  maxHolds = 2,
  onClose,
  onUpdated,
}: UnitDetailsModalProps) {
  const [bhk, setBhk] = useState<number>(2);
  const [carpetArea, setCarpetArea] = useState<string>("");
  const [price, setPrice] = useState<string>("");
  const [facing, setFacing] = useState<Facing>("EAST");
  const [status, setStatus] = useState<UnitStatus>("AVAILABLE");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (unit) {
      setBhk(unit.bhk);
      setCarpetArea(String(unit.carpetArea));
      setPrice(String(unit.price));
      setFacing(unit.facing);
      setStatus(unit.status);
      setSubmitting(false);
      setError(null);
      setSuccess(null);
    }
  }, [unit]);

  useEffect(() => {
    if (!unit) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [unit, onClose]);

  const livePricePerSqFt = unit
    ? mode === "BUILDER"
      ? calculatePricePerSqFt(Number(price), Number(carpetArea))
      : calculatePricePerSqFt(unit.price, unit.carpetArea)
    : 0;

  async function handleHoldUnit() {
    if (!unit) return;
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/units/${unit.id}/hold`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to place hold on unit.");
        return;
      }
      setSuccess(json.message || "Unit placed on hold.");
      window.dispatchEvent(
        new CustomEvent("estateflow:holds-updated", {
          detail: Math.min(maxHolds, activeHoldsCount + 1),
        })
      );
      await onUpdated();
    } catch {
      setError("Network error while placing hold.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReleaseHold() {
    if (!unit) return;
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/units/${unit.id}/release`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to release hold.");
        return;
      }
      setSuccess(json.message || "Hold released successfully.");
      window.dispatchEvent(
        new CustomEvent("estateflow:holds-updated", {
          detail: Math.max(0, activeHoldsCount - 1),
        })
      );
      await onUpdated();
    } catch {
      setError("Network error while releasing hold.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleBuilderSave(e: React.FormEvent) {
    e.preventDefault();
    if (!unit) return;
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/units/${unit.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bhk: Number(bhk),
          carpetArea: Number(carpetArea),
          price: Number(price),
          facing,
          status,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to update unit.");
        return;
      }
      setSuccess("Unit details updated successfully.");
      await onUpdated();
    } catch {
      setError("Network error while updating unit.");
    } finally {
      setSubmitting(false);
    }
  }

  const limitReached = activeHoldsCount >= maxHolds;

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {unit && (
          <motion.div
            key="unit-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 z-50 !mt-0 flex items-center justify-center bg-black/75 p-4"
          >
            <motion.div
              key={unit.id}
              role="dialog"
              aria-modal="true"
              aria-labelledby="unit-details-modal-title"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg overflow-hidden rounded-[20px] border border-white/[0.12] bg-[#121419] text-[#F5F6F8] shadow-2xl"
            >
              {/* Header */}
              <div className="flex items-start justify-between border-b border-white/[0.08] bg-[#0D0E11] px-6 py-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3
                      id="unit-details-modal-title"
                      className="text-xl font-semibold tracking-tight text-[#F5F6F8]"
                    >
                      Unit {unit.unitNumber}
                    </h3>
                    <StatusBadge status={unit.status} />
                  </div>
                  <p className="mt-1 text-xs font-medium text-[#9298A5]">
                    {projectName} · {towerName} · Floor {unit.floor}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg p-1.5 text-[#9298A5] transition-colors hover:bg-white/[0.08] hover:text-white"
                  aria-label="Close modal"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-6">
                {error && (
                  <div className="mb-4 flex items-start gap-2 rounded-[12px] border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {success && (
                  <div className="mb-4 flex items-start gap-2 rounded-[12px] border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{success}</span>
                  </div>
                )}

                {mode === "BUYER" ? (
                  <div className="space-y-5">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-[14px] border border-white/[0.08] bg-white/[0.04] p-3.5">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-[#9298A5]">
                          <Building className="h-3.5 w-3.5 text-[#527BFF]" />
                          Configuration
                        </div>
                        <p className="mt-1 text-base font-semibold text-[#F5F6F8]">
                          {unit.bhk} BHK
                        </p>
                      </div>

                      <div className="rounded-[14px] border border-white/[0.08] bg-white/[0.04] p-3.5">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-[#9298A5]">
                          <Maximize2 className="h-3.5 w-3.5 text-[#527BFF]" />
                          Carpet Area
                        </div>
                        <p className="mt-1 text-base font-semibold tabular-nums text-[#F5F6F8]">
                          {unit.carpetArea.toLocaleString("en-IN")} sq ft
                        </p>
                      </div>

                      <div className="rounded-[14px] border border-white/[0.08] bg-white/[0.04] p-3.5">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-[#9298A5]">
                          <Compass className="h-3.5 w-3.5 text-[#527BFF]" />
                          Facing
                        </div>
                        <p className="mt-1 text-base font-semibold text-[#F5F6F8]">
                          {formatFacing(unit.facing)}
                        </p>
                      </div>

                      <div className="rounded-[14px] border border-white/[0.08] bg-white/[0.04] p-3.5">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-[#9298A5]">
                          <Layers className="h-3.5 w-3.5 text-[#527BFF]" />
                          Floor & Tower
                        </div>
                        <p className="mt-1 text-base font-semibold text-[#F5F6F8]">
                          Floor {unit.floor} · {towerName}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-[14px] border border-[#527BFF]/30 bg-[#527BFF]/10 p-4">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8da9ff]">
                          Total Unit Price
                        </p>
                        <p className="mt-0.5 text-2xl font-semibold tabular-nums text-[#F5F6F8]">
                          {formatCurrency(unit.price)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-medium text-[#9298A5]">
                          Price per sq ft
                        </p>
                        <p className="mt-0.5 flex items-center justify-end gap-0.5 text-base font-semibold tabular-nums text-[#8da9ff]">
                          <IndianRupee className="h-4 w-4" />
                          {livePricePerSqFt.toLocaleString("en-IN")} / sq ft
                        </p>
                      </div>
                    </div>

                    {/* Action Controls */}
                    <div className="border-t border-white/[0.08] pt-4">
                      {unit.status === "AVAILABLE" && (
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between text-xs text-[#9298A5]">
                            <span>Your active holds</span>
                            <span className="font-semibold tabular-nums text-[#F5F6F8]">
                              {activeHoldsCount} / {maxHolds} used
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={handleHoldUnit}
                            disabled={submitting || limitReached}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-[12px] bg-[#527BFF] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#4169F0] disabled:cursor-not-allowed disabled:bg-white/[0.1] disabled:text-[#9298A5]"
                          >
                            <BookmarkPlus className="h-4 w-4" />
                            {submitting
                              ? "Placing Hold..."
                              : limitReached
                              ? "Maximum 2 Holds Reached"
                              : "Hold This Unit"}
                          </button>
                          {limitReached && (
                            <p className="text-center text-xs text-amber-300">
                              Release one of your existing holds on the My Holds page to hold another unit.
                            </p>
                          )}
                        </div>
                      )}

                      {unit.status === "ON_HOLD" && unit.isHeldByCurrentUser && (
                        <div className="space-y-2.5">
                          <p className="rounded-[12px] border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-300">
                            This unit is currently reserved on hold by you. Releasing it will make it available to other buyers immediately.
                          </p>
                          <button
                            type="button"
                            onClick={handleReleaseHold}
                            disabled={submitting}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-[12px] border border-amber-500/35 bg-amber-500/15 px-4 py-3 text-sm font-semibold text-amber-200 transition-colors hover:bg-amber-500/25 disabled:opacity-50"
                          >
                            <BookmarkMinus className="h-4 w-4" />
                            {submitting ? "Releasing Hold..." : "Release My Hold"}
                          </button>
                        </div>
                      )}

                      {unit.status === "ON_HOLD" && !unit.isHeldByCurrentUser && (
                        <div className="rounded-[12px] border border-amber-500/25 bg-amber-500/10 p-3.5 text-center text-sm font-medium text-amber-300">
                          This unit is currently on hold by another buyer and cannot be held right now.
                        </div>
                      )}

                      {unit.status === "BOOKED" && (
                        <div className="rounded-[12px] border border-rose-500/25 bg-rose-500/10 p-3.5 text-center text-sm font-medium text-rose-300">
                          This unit is already booked and unavailable for holds.
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  /* BUILDER MODE FORM */
                  <form onSubmit={handleBuilderSave} className="space-y-4">
                    {unit.activeHold && (
                      <div className="rounded-[12px] border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-200">
                        <p className="font-semibold">
                          Currently held by {unit.activeHold.buyerName} ({unit.activeHold.buyerEmail})
                        </p>
                        <p className="mt-0.5 text-amber-300/80">
                          Held on {formatDate(unit.activeHold.heldAt)}. Changing status to Available or Booked will close this active hold.
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-[#9298A5]">
                          BHK Configuration
                        </label>
                        <select
                          value={bhk}
                          onChange={(e) => setBhk(Number(e.target.value))}
                          className="glass-input"
                        >
                          <option value={1}>1 BHK</option>
                          <option value={2}>2 BHK</option>
                          <option value={3}>3 BHK</option>
                        </select>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-[#9298A5]">
                          Carpet Area (sq ft)
                        </label>
                        <input
                          type="number"
                          min="100"
                          step="1"
                          required
                          value={carpetArea}
                          onChange={(e) => setCarpetArea(e.target.value)}
                          className="glass-input"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-[#9298A5]">
                          Unit Price (INR)
                        </label>
                        <input
                          type="number"
                          min="100000"
                          step="10000"
                          required
                          value={price}
                          onChange={(e) => setPrice(e.target.value)}
                          className="glass-input"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-[#9298A5]">
                          Facing Direction
                        </label>
                        <select
                          value={facing}
                          onChange={(e) => setFacing(e.target.value as Facing)}
                          className="glass-input"
                        >
                          {FACING_OPTIONS.map((f) => (
                            <option key={f} value={f}>
                              {formatFacing(f)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 items-center gap-4">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-[#9298A5]">
                          Unit Status
                        </label>
                        <select
                          value={status}
                          onChange={(e) => setStatus(e.target.value as UnitStatus)}
                          className="glass-input"
                        >
                          <option value="AVAILABLE">Available</option>
                          <option value="ON_HOLD">On Hold</option>
                          <option value="BOOKED">Booked</option>
                        </select>
                      </div>

                      <div className="rounded-[12px] border border-white/[0.08] bg-white/[0.04] px-3.5 py-2.5">
                        <p className="text-[11px] font-medium text-[#9298A5]">
                          Calculated Rate
                        </p>
                        <p className="text-sm font-semibold tabular-nums text-[#8da9ff]">
                          ₹{livePricePerSqFt.toLocaleString("en-IN")} / sq ft
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-3 border-t border-white/[0.08] pt-4">
                      <button
                        type="button"
                        onClick={onClose}
                        className="rounded-[12px] border border-white/[0.1] bg-white/[0.04] px-4 py-2 text-sm font-medium text-[#F5F6F8] transition-colors hover:bg-white/[0.08]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="rounded-[12px] bg-[#527BFF] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4169F0] disabled:opacity-50"
                      >
                        {submitting ? "Saving..." : "Save Changes"}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
