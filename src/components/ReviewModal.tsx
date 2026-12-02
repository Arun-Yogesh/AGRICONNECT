"use client";

import React, { useState } from "react";
import { Star, X } from "lucide-react";
import { DealItem, ReviewItem } from "@/types/agriconnect";

interface ReviewModalProps {
  open: boolean;
  deal: DealItem | null;
  existingReview?: ReviewItem | null;
  targetName: string;
  onClose: () => void;
  onSaved: () => void;
}

function StarPicker({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-earth-200 bg-earth-50/70 px-4 py-3">
      <div>
        <p className="text-sm font-semibold text-stone-800">{label}</p>
        <p className="text-xs text-stone-500">{hint}</p>
      </div>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            className="p-0.5 transition hover:scale-110"
          >
            <Star
              className={`h-5 w-5 ${
                star <= value
                  ? "fill-amber-400 text-amber-500"
                  : "text-stone-300"
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

export function ReviewModal({
  open,
  deal,
  existingReview,
  targetName,
  onClose,
  onSaved,
}: ReviewModalProps) {
  const [paymentPromptness, setPaymentPromptness] = useState(
    existingReview?.paymentPromptness ?? 5
  );
  const [onTimePickup, setOnTimePickup] = useState(
    existingReview?.onTimePickup ?? 5
  );
  const [qualityAccuracy, setQualityAccuracy] = useState(
    existingReview?.qualityAccuracy ?? 5
  );
  const [comment, setComment] = useState(existingReview?.comment ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!open || !deal) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!deal) return;
    setError("");
    setSaving(true);
    try {
      const url = existingReview
        ? `/api/reviews/${existingReview.id}`
        : "/api/reviews";
      const method = existingReview ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          existingReview
            ? { paymentPromptness, onTimePickup, qualityAccuracy, comment }
            : {
                dealId: deal.id,
                paymentPromptness,
                onTimePickup,
                qualityAccuracy,
                comment,
              }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save review.");
        return;
      }
      onSaved();
      onClose();
    } catch {
      setError("Network error while saving review.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-earth-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-earth-200 bg-emerald-800 px-6 py-4 text-white rounded-t-2xl">
          <div>
            <h3 className="text-lg font-bold">
              {existingReview ? "Edit Review" : "Rate Partner"} — {targetName}
            </h3>
            <p className="text-xs text-emerald-100">
              Updates {targetName}&apos;s Dynamic Trust Score in SQLite immediately
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-emerald-100 hover:bg-white/15"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm text-rose-700">
              {error}
            </div>
          )}

          <StarPicker
            label="Payment Promptness (35% weight)"
            hint="Timely UPI/NEFT/RTGS settlement"
            value={paymentPromptness}
            onChange={setPaymentPromptness}
          />
          <StarPicker
            label="On-Time Pickup & Dispatch (30% weight)"
            hint="Adherence to agreed pickup schedule"
            value={onTimePickup}
            onChange={setOnTimePickup}
          />
          <StarPicker
            label="Quality & Weight Accuracy (35% weight)"
            hint="Grade consistency & transparent weighing"
            value={qualityAccuracy}
            onChange={setQualityAccuracy}
          />

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-600">
              Review Comment *
            </label>
            <textarea
              required
              rows={3}
              minLength={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share experience on payment speed, crop grade, and weighbridge accuracy..."
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              {saving
                ? "Submitting..."
                : existingReview
                  ? "Update Review"
                  : "Submit Review"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
