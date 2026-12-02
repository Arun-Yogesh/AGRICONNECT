export const MIDDLEMAN_DEDUCTION_RATE = 0.12;

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatDate(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function toInputDate(isoOrDate?: string | Date | null): string {
  if (!isoOrDate) {
    return new Date().toISOString().slice(0, 10);
  }
  const d = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  return d.toISOString().slice(0, 10);
}

export function getMiddlemanNetRate(mandiBenchmarkPrice: number): number {
  return Math.round(mandiBenchmarkPrice * (1 - MIDDLEMAN_DEDUCTION_RATE));
}

export function estimateProfitSaved(
  directPrice: number,
  mandiBenchmarkPrice: number,
  quantity: number
): number {
  const middlemanNet = mandiBenchmarkPrice * (1 - MIDDLEMAN_DEDUCTION_RATE);
  return Math.max(0, Math.round((directPrice - middlemanNet) * quantity));
}

export function getVerificationBadgeStyle(status?: string): string {
  switch (status) {
    case "Verified":
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
    case "Pending":
      return "bg-amber-100 text-amber-800 border-amber-200";
    case "Rejected":
      return "bg-rose-100 text-rose-800 border-rose-200";
    default:
      return "bg-stone-100 text-stone-700 border-stone-200";
  }
}

export function getStatusBadgeStyle(status?: string): string {
  switch (status) {
    case "Available":
    case "Accepted":
    case "Completed":
    case "Verified":
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
    case "Reserved":
    case "Pending":
    case "Picked Up & Paid":
      return "bg-amber-100 text-amber-800 border-amber-200";
    case "Countered":
      return "bg-sky-100 text-sky-800 border-sky-200";
    case "Sold":
      return "bg-earth-200 text-earth-800 border-earth-300";
    case "Rejected":
    case "Cancelled":
    case "Withdrawn":
      return "bg-rose-100 text-rose-800 border-rose-200";
    default:
      return "bg-stone-100 text-stone-700 border-stone-200";
  }
}
