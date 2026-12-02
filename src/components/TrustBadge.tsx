"use client";

import React from "react";
import { ShieldCheck, Clock, ShieldAlert, Shield, Award } from "lucide-react";
import { getVerificationBadgeStyle } from "@/lib/format";

export function VerificationBadge({ status }: { status?: string }) {
  const s = status || "Unverified";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getVerificationBadgeStyle(s)}`}
    >
      {s === "Verified" && <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />}
      {s === "Pending" && <Clock className="h-3.5 w-3.5 text-amber-700" />}
      {s === "Rejected" && <ShieldAlert className="h-3.5 w-3.5 text-rose-700" />}
      {s === "Unverified" && <Shield className="h-3.5 w-3.5 text-stone-500" />}
      {s}
    </span>
  );
}

export function TrustScorePill({
  score,
  onClick,
  size = "sm",
}: {
  score: number;
  onClick?: () => void;
  size?: "sm" | "md";
}) {
  const colorClass =
    score >= 80
      ? "bg-emerald-700 text-white hover:bg-emerald-800"
      : score >= 50
        ? "bg-amber-600 text-white hover:bg-amber-700"
        : "bg-stone-600 text-white hover:bg-stone-700";

  return (
    <button
      type="button"
      onClick={onClick}
      title="Click to view Trust Score breakdown"
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold transition shadow-sm ${colorClass} ${
        size === "md" ? "px-3 py-1 text-sm" : "px-2.5 py-0.5 text-xs"
      }`}
    >
      <Award className={size === "md" ? "h-4 w-4" : "h-3.5 w-3.5"} />
      <span>Trust {score}/100</span>
    </button>
  );
}
