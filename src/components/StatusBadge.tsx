import type { UnitStatus } from "@/types/inventory";

export const STATUS_META: Record<
  UnitStatus,
  {
    label: string;
    badgeClass: string;
    dotClass: string;
    cellClass: string;
  }
> = {
  AVAILABLE: {
    label: "Available",
    badgeClass: "border-emerald-500/30 bg-emerald-500/12 text-emerald-300",
    dotClass: "bg-emerald-400",
    cellClass:
      "border-emerald-500/25 bg-emerald-500/[0.08] text-[#F5F6F8] hover:border-emerald-400/50 hover:bg-emerald-500/[0.15]",
  },
  ON_HOLD: {
    label: "On Hold",
    badgeClass: "border-amber-500/30 bg-amber-500/12 text-amber-300",
    dotClass: "bg-amber-400",
    cellClass:
      "border-amber-500/25 bg-amber-500/[0.08] text-[#F5F6F8] hover:border-amber-400/50 hover:bg-amber-500/[0.15]",
  },
  BOOKED: {
    label: "Booked",
    badgeClass: "border-rose-500/30 bg-rose-500/12 text-rose-300",
    dotClass: "bg-rose-400",
    cellClass:
      "border-rose-500/25 bg-rose-500/[0.07] text-[#F5F6F8] hover:border-rose-400/45 hover:bg-rose-500/[0.13]",
  },
};

export function StatusBadge({ status }: { status: UnitStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      {meta.label}
    </span>
  );
}

export function InventoryLegend({ showYourHold = false }: { showYourHold?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-[14px] border border-white/[0.09] bg-white/[0.045] px-4 py-2.5 text-xs font-medium text-[#9298A5] backdrop-blur-md">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9298A5]/80">
        Legend:
      </span>
      <div className="flex items-center gap-2 text-[#F5F6F8]">
        <span className="h-3 w-3 rounded border border-emerald-400/60 bg-emerald-500/30" />
        <span>Available</span>
      </div>
      <div className="flex items-center gap-2 text-[#F5F6F8]">
        <span className="h-3 w-3 rounded border border-amber-400/60 bg-amber-500/30" />
        <span>On Hold</span>
      </div>
      <div className="flex items-center gap-2 text-[#F5F6F8]">
        <span className="h-3 w-3 rounded border border-rose-400/60 bg-rose-500/30" />
        <span>Booked</span>
      </div>
      {showYourHold && (
        <div className="flex items-center gap-2 text-[#F5F6F8]">
          <span className="h-3 w-3 rounded border-2 border-[#527BFF] bg-amber-500/40" />
          <span>Held by You</span>
        </div>
      )}
    </div>
  );
}
