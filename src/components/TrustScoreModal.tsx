"use client";

import React, { useEffect, useState } from "react";
import { Award, CheckCircle2, Star, Truck, Wallet, X, MapPin, ShieldCheck } from "lucide-react";
import { UserProfile, ReviewItem } from "@/types/agriconnect";
import { VerificationBadge } from "./TrustBadge";
import { formatDate } from "@/lib/format";

interface TrustScoreModalProps {
  userId: string | null;
  initialUser?: Partial<UserProfile> | null;
  onClose: () => void;
}

export function TrustScoreModal({ userId, initialUser, onClose }: TrustScoreModalProps) {
  const [profile, setProfile] = useState<(UserProfile & { receivedReviews?: ReviewItem[] }) | null>(
    initialUser ? (initialUser as UserProfile) : null
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    setLoading(true);
    fetch(`/api/users/${userId}`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && data.user) {
          setProfile(data.user);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (!userId) return null;

  const score = profile?.trustScore ?? 0;
  const verPts = profile?.trustVerificationPts ?? 0;
  const dealsPts = profile?.trustDealsPts ?? 0;
  const ratingPts = profile?.trustRatingPts ?? 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-earth-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-earth-200 bg-gradient-to-r from-emerald-800 to-emerald-700 px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
              <Award className="h-6 w-6 text-amber-300" />
            </div>
            <div>
              <h3 className="text-lg font-bold">
                {profile?.name || "Loading profile..."} — Trust Score Breakdown
              </h3>
              <p className="flex items-center gap-2 text-xs text-emerald-100">
                <span className="uppercase tracking-wider">{profile?.role}</span>
                {profile?.district && (
                  <span className="inline-flex items-center gap-1">
                    • <MapPin className="h-3 w-3" /> {profile.district}, {profile.state}
                  </span>
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-emerald-100 hover:bg-white/15 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 p-6">
          {/* Top Score Summary */}
          <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-earth-200 bg-earth-50 p-5 sm:flex-row">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <VerificationBadge status={profile?.verificationStatus} />
                {profile?.kisanId && (
                  <span className="rounded-md bg-white px-2 py-0.5 text-xs font-medium text-stone-700 border border-earth-200">
                    Kisan ID: {profile.kisanId}
                  </span>
                )}
                {profile?.mandiLicense && (
                  <span className="rounded-md bg-white px-2 py-0.5 text-xs font-medium text-stone-700 border border-earth-200">
                    Mandi Lic: {profile.mandiLicense}
                  </span>
                )}
                {profile?.gstNumber && (
                  <span className="rounded-md bg-white px-2 py-0.5 text-xs font-medium text-stone-700 border border-earth-200">
                    GST: {profile.gstNumber}
                  </span>
                )}
              </div>
              {profile?.bio && <p className="mt-2 text-sm text-stone-600">{profile.bio}</p>}
            </div>

            <div className="flex shrink-0 flex-col items-center rounded-2xl bg-white px-6 py-3 shadow-sm border border-earth-200">
              <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Dynamic Score
              </span>
              <span className="text-4xl font-extrabold text-emerald-700">
                {score}
                <span className="text-base font-semibold text-stone-400">/100</span>
              </span>
            </div>
          </div>

          {/* 3-Pillar Score Formula */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold uppercase tracking-wider text-stone-500">
              How This Score Is Calculated (Live From SQLite)
            </h4>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-earth-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    KYC Verified
                  </span>
                  <span className="text-sm font-bold text-emerald-700">+{verPts} / 20</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-100">
                  <div
                    className="h-full rounded-full bg-emerald-600"
                    style={{ width: `${(verPts / 20) * 100}%` }}
                  />
                </div>
                <p className="mt-1.5 text-xs text-stone-500">
                  Status: <strong>{profile?.verificationStatus}</strong>
                </p>
              </div>

              <div className="rounded-xl border border-earth-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600">
                    <CheckCircle2 className="h-4 w-4 text-amber-600" />
                    Completed Deals
                  </span>
                  <span className="text-sm font-bold text-amber-700">+{dealsPts} / 30</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-100">
                  <div
                    className="h-full rounded-full bg-amber-500"
                    style={{ width: `${(dealsPts / 30) * 100}%` }}
                  />
                </div>
                <p className="mt-1.5 text-xs text-stone-500">
                  {profile?.completedDealsCount ?? 0} deals × 6 pts (max 30)
                </p>
              </div>

              <div className="rounded-xl border border-earth-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600">
                    <Star className="h-4 w-4 text-emerald-600" />
                    Weighted Ratings
                  </span>
                  <span className="text-sm font-bold text-emerald-700">+{ratingPts} / 50</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-100">
                  <div
                    className="h-full rounded-full bg-emerald-600"
                    style={{ width: `${(ratingPts / 50) * 100}%` }}
                  />
                </div>
                <p className="mt-1.5 text-xs text-stone-500">
                  Based on {profile?.reviewsCount ?? 0} mutual reviews
                </p>
              </div>
            </div>

            {/* Weighted Rating Sub-Dimensions */}
            <div className="rounded-xl border border-earth-200 bg-stone-50 p-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-600">
                    <Wallet className="h-3.5 w-3.5 text-emerald-700" />
                    Payment Promptness (35%)
                  </div>
                  <p className="mt-1 text-lg font-bold text-stone-900">
                    {(profile?.avgPaymentRating ?? 0).toFixed(2)}{" "}
                    <span className="text-xs font-normal text-stone-500">/ 5.0</span>
                  </p>
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-600">
                    <Truck className="h-3.5 w-3.5 text-amber-700" />
                    On-Time Pickup (30%)
                  </div>
                  <p className="mt-1 text-lg font-bold text-stone-900">
                    {(profile?.avgPickupRating ?? 0).toFixed(2)}{" "}
                    <span className="text-xs font-normal text-stone-500">/ 5.0</span>
                  </p>
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-600">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                    Quality & Weight (35%)
                  </div>
                  <p className="mt-1 text-lg font-bold text-stone-900">
                    {(profile?.avgQualityRating ?? 0).toFixed(2)}{" "}
                    <span className="text-xs font-normal text-stone-500">/ 5.0</span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Reviews List */}
          <div>
            <h4 className="mb-3 text-sm font-bold uppercase tracking-wider text-stone-500">
              Verified Deal Reviews ({profile?.receivedReviews?.length ?? profile?.reviewsCount ?? 0})
            </h4>
            {loading ? (
              <p className="text-sm text-stone-500">Loading reviews...</p>
            ) : !profile?.receivedReviews || profile.receivedReviews.length === 0 ? (
              <div className="rounded-xl border border-dashed border-stone-300 p-4 text-center text-sm text-stone-500">
                No mutual reviews recorded yet.
              </div>
            ) : (
              <div className="space-y-3">
                {profile.receivedReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-xl border border-earth-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-stone-900">
                          {rev.reviewer?.name || "Verified Partner"}
                        </span>
                        <span className="rounded bg-earth-100 px-2 py-0.5 text-[11px] font-semibold text-earth-800">
                          {rev.reviewer?.role}
                        </span>
                        {rev.deal?.lot?.cropName && (
                          <span className="text-xs text-stone-500">
                            • {rev.deal.lot.cropName}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 text-sm font-bold text-amber-600">
                        <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                        {rev.overallRating.toFixed(1)}
                      </div>
                    </div>
                    <p className="mt-2 text-sm text-stone-700">{rev.comment}</p>
                    <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-stone-500">
                      <span>Payment: {rev.paymentPromptness}/5</span>
                      <span>Pickup: {rev.onTimePickup}/5</span>
                      <span>Quality: {rev.qualityAccuracy}/5</span>
                      <span>• {formatDate(rev.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
