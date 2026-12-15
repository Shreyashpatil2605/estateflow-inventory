export function formatCurrency(amount: number | string): string {
  const num = typeof amount === "string" ? Number(amount) : amount;
  if (!Number.isFinite(num)) return "₹0";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatCompactCurrency(amount: number | string): string {
  const num = typeof amount === "string" ? Number(amount) : amount;
  if (!Number.isFinite(num)) return "₹0";
  if (num >= 10000000) {
    return `₹${(num / 10000000).toFixed(2)} Cr`;
  }
  if (num >= 100000) {
    return `₹${(num / 100000).toFixed(2)} L`;
  }
  return formatCurrency(num);
}

export function calculatePricePerSqFt(
  price: number | string,
  carpetArea: number
): number {
  const numericPrice = typeof price === "string" ? Number(price) : price;
  if (!Number.isFinite(numericPrice) || !Number.isFinite(carpetArea) || carpetArea <= 0) {
    return 0;
  }
  return Math.round(numericPrice / carpetArea);
}

export function formatFacing(facing: string): string {
  return facing
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join("-");
}

export function formatDate(date: string | Date): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "TBD";
  return new Intl.DateTimeFormat("en-IN", {
    month: "short",
    year: "numeric",
    day: "numeric",
  }).format(d);
}

export function formatUnitNumber(
  towerCode: string,
  floor: number,
  unitPosition: number
): string {
  const cleanCode = towerCode.toUpperCase().replace(/[^A-Z0-9]/g, "") || "T";
  const numberSuffix = floor * 100 + unitPosition;
  return `${cleanCode}-${numberSuffix}`;
}
