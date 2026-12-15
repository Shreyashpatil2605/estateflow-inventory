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
    badgeClass:
      "border-[#16866A]/30 bg-[#16866A]/12 text-[#16866A] dark:text-emerald-300",
    dotClass: "bg-[#16866A]",
    cellClass:
      "border-[#16866A]/30 bg-[#16866A]/[0.09] text-[var(--text-primary)] hover:border-[#16866A]/60 hover:bg-[#16866A]/[0.16]",
  },
  ON_HOLD: {
    label: "On Hold",
    badgeClass:
      "border-[#E8AC42]/40 bg-[#E8AC42]/15 text-[#A16B0B] dark:text-amber-300",
    dotClass: "bg-[#E8AC42]",
    cellClass:
      "border-[#E8AC42]/40 bg-[#E8AC42]/[0.12] text-[var(--text-primary)] hover:border-[#E8AC42]/70 hover:bg-[#E8AC42]/[0.20]",
  },
  BOOKED: {
    label: "Booked",
    badgeClass:
      "border-[#F07859]/35 bg-[#F07859]/14 text-[#C24729] dark:text-[#F69B84]",
    dotClass: "bg-[#F07859]",
    cellClass:
      "border-[#F07859]/30 bg-[#F07859]/[0.10] text-[var(--text-primary)] hover:border-[#F07859]/55 hover:bg-[#F07859]/[0.18]",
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
    <div className="flex flex-wrap items-center gap-4 rounded-[14px] border border-[var(--border-glass)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-medium text-[var(--text-secondary)] shadow-xs">
      <span className="text-[11px] font-semibold uppercase tracking-wider opacity-80">
        Legend:
      </span>
      <div className="flex items-center gap-2 text-[var(--text-primary)]">
        <span className="h-3 w-3 rounded border border-[#16866A]/60 bg-[#16866A]/30" />
        <span>Available</span>
      </div>
      <div className="flex items-center gap-2 text-[var(--text-primary)]">
        <span className="h-3 w-3 rounded border border-[#E8AC42]/70 bg-[#E8AC42]/35" />
        <span>On Hold</span>
      </div>
      <div className="flex items-center gap-2 text-[var(--text-primary)]">
        <span className="h-3 w-3 rounded border border-[#F07859]/60 bg-[#F07859]/30" />
        <span>Booked</span>
      </div>
      {showYourHold && (
        <div className="flex items-center gap-2 text-[var(--text-primary)]">
          <span className="h-3 w-3 rounded border-2 border-[#9B83D5] bg-[#E8AC42]/35" />
          <span>Held by You</span>
        </div>
      )}
    </div>
  );
}
