"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Leaf,
  MapPin,
  Search,
  ShieldCheck,
  Sprout,
  Store,
  TrendingUp,
  UserCheck,
} from "lucide-react";
import { CropLotItem, UserProfile } from "@/types/agriconnect";
import { estimateProfitSaved, formatDate, formatINR } from "@/lib/format";
import { TrustScorePill, VerificationBadge } from "./TrustBadge";

interface MarketplaceLandingProps {
  onDemoLogin: (preset: string) => void;
  onOpenAuth: (tab?: "login" | "register") => void;
  onOpenTrust: (u: Partial<UserProfile>) => void;
}

export function MarketplaceLanding({
  onDemoLogin,
  onOpenAuth,
  onOpenTrust,
}: MarketplaceLandingProps) {
  const [lots, setLots] = useState<CropLotItem[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams();
    params.set("status", "Available");
    if (search.trim()) params.set("search", search.trim());
    if (category !== "ALL") params.set("category", category);
    if (verifiedOnly) params.set("verifiedOnly", "true");

    setLoading(true);
    fetch(`/api/lots?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        setLots(data.lots || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [search, category, verifiedOnly]);

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-emerald-900/10 bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-950 p-6 text-white shadow-xl sm:p-10">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-5 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-950/50 px-3.5 py-1 text-xs font-semibold text-amber-300">
              <Sprout className="h-3.5 w-3.5" />
              Direct Farmer-to-Dealer Agri-Marketplace
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
              Sell Harvest Direct.{" "}
              <span className="text-amber-300">Keep Every Rupee</span> of Profit.
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-emerald-100 sm:text-base">
              AGRICONNECT eliminates middleman arhatiya deductions by connecting KYC-verified
              farmers directly with verified bulk dealers — backed by transparent Mandi
              benchmarks and a live 0–100 Trust Score engine.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenAuth("register")}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-extrabold text-stone-950 shadow-md hover:bg-amber-300 transition"
              >
                Register Farmer / Dealer
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth("login")}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-bold text-white hover:bg-white/20 transition"
              >
                Sign In to Dashboard
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-3 border-t border-white/15">
              <div>
                <p className="text-xl font-extrabold text-amber-300 sm:text-2xl">0%</p>
                <p className="text-xs text-emerald-100">Middleman Commission</p>
              </div>
              <div>
                <p className="text-xl font-extrabold text-amber-300 sm:text-2xl">100%</p>
                <p className="text-xs text-emerald-100">KYC + Trust Verified</p>
              </div>
              <div>
                <p className="text-xl font-extrabold text-amber-300 sm:text-2xl">SQLite</p>
                <p className="text-xs text-emerald-100">Full Persistent CRUD</p>
              </div>
            </div>
          </div>

          {/* 1-Click Demo Cards */}
          <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md lg:col-span-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-amber-300">
              1-Click Presentation Demo Login
            </h2>
            <p className="mt-1 text-xs text-emerald-100">
              Jump directly into any role dashboard with real SQLite-backed persistence:
            </p>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => onDemoLogin("VERIFIED_FARMER")}
                className="flex flex-col items-start rounded-xl bg-white p-3.5 text-left text-stone-900 shadow-sm hover:bg-emerald-50 transition"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Verified Farmer
                </span>
                <span className="mt-1 text-xs font-semibold text-stone-800">
                  Rajeshwar Patil
                </span>
                <span className="text-[11px] text-stone-500">Nashik • Onions & Grapes</span>
              </button>

              <button
                type="button"
                onClick={() => onDemoLogin("PENDING_FARMER")}
                className="flex flex-col items-start rounded-xl bg-white p-3.5 text-left text-stone-900 shadow-sm hover:bg-amber-50 transition"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800">
                  <Leaf className="h-4 w-4 text-amber-600" />
                  Pending Farmer
                </span>
                <span className="mt-1 text-xs font-semibold text-stone-800">
                  Sukhvinder Singh
                </span>
                <span className="text-[11px] text-stone-500">Ludhiana • Basmati & Wheat</span>
              </button>

              <button
                type="button"
                onClick={() => onDemoLogin("VERIFIED_DEALER")}
                className="flex flex-col items-start rounded-xl bg-white p-3.5 text-left text-stone-900 shadow-sm hover:bg-emerald-50 transition"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                  <Store className="h-4 w-4 text-emerald-600" />
                  Verified Dealer
                </span>
                <span className="mt-1 text-xs font-semibold text-stone-800">
                  Vikram Agro Traders
                </span>
                <span className="text-[11px] text-stone-500">Pune • APMC & GST Verified</span>
              </button>

              <button
                type="button"
                onClick={() => onDemoLogin("ADMIN")}
                className="flex flex-col items-start rounded-xl bg-white p-3.5 text-left text-stone-900 shadow-sm hover:bg-stone-100 transition"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-800">
                  <UserCheck className="h-4 w-4 text-stone-700" />
                  Admin Officer
                </span>
                <span className="mt-1 text-xs font-semibold text-stone-800">
                  Ananya Sharma
                </span>
                <span className="text-[11px] text-stone-500">Approve KYC & Moderate</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Value Pillars */}
      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-earth-200 bg-white p-5 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <TrendingUp className="h-5 w-5" />
          </div>
          <h3 className="mt-3 text-base font-bold text-stone-900">
            Profit Saved Calculator
          </h3>
          <p className="mt-1 text-sm text-stone-600">
            Compare every direct offer against the Mandi benchmark and the 12% middleman cut to
            see real farm-gate savings.
          </p>
        </div>

        <div className="rounded-2xl border border-earth-200 bg-white p-5 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <Award className="h-5 w-5" />
          </div>
          <h3 className="mt-3 text-base font-bold text-stone-900">
            Dynamic Trust Engine (0–100)
          </h3>
          <p className="mt-1 text-sm text-stone-600">
            Click any Trust pill to inspect KYC verification (+20), completed deals, and weighted
            payment, pickup & quality ratings.
          </p>
        </div>

        <div className="rounded-2xl border border-earth-200 bg-white p-5 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <h3 className="mt-3 text-base font-bold text-stone-900">
            End-to-End Deal Lifecycle
          </h3>
          <p className="mt-1 text-sm text-stone-600">
            Direct offers, counter-offers, accepted deals, pickup tracking, and mutual reviews all
            persist cleanly in SQLite.
          </p>
        </div>
      </section>

      {/* Live Marketplace Preview */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-stone-900">
              Live Direct Crop Lots ({lots.length})
            </h2>
            <p className="text-sm text-stone-600">
              Browse active farm-gate harvests. Sign in as Verified Dealer to submit direct bids.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search crop or district..."
                className="rounded-xl border border-stone-300 bg-white pl-9 pr-3 py-2 text-sm"
              />
            </div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
            >
              {["ALL", "Grains", "Pulses", "Vegetables", "Fruits", "Oilseeds", "Spices"].map(
                (c) => (
                  <option key={c} value={c}>
                    {c === "ALL" ? "All Categories" : c}
                  </option>
                )
              )}
            </select>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => setVerifiedOnly(e.target.checked)}
                className="h-4 w-4 rounded text-emerald-700"
              />
              Verified Only
            </label>
          </div>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-earth-200 bg-white p-10 text-center text-sm text-stone-500">
            Loading live crop lots from SQLite...
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {lots.map((lot) => {
              const estSaved = estimateProfitSaved(
                lot.askingPrice,
                lot.mandiBenchmarkPrice,
                lot.quantity
              );
              return (
                <div
                  key={lot.id}
                  className="flex flex-col justify-between rounded-2xl border border-earth-200 bg-white p-5 shadow-sm"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="rounded bg-earth-100 px-2 py-0.5 text-[11px] font-bold uppercase text-earth-800">
                          {lot.category} • Grade {lot.grade}
                        </span>
                        <h3 className="mt-1.5 text-lg font-extrabold text-stone-900">
                          {lot.cropName}
                        </h3>
                      </div>
                      <div className="rounded-xl bg-emerald-50 px-3 py-1 text-right">
                        <span className="block text-base font-extrabold text-emerald-700">
                          {formatINR(lot.askingPrice)}
                        </span>
                        <span className="text-[11px] text-stone-500">/{lot.unit}</span>
                      </div>
                    </div>

                    <p className="mt-2 text-xs text-stone-600 line-clamp-2">{lot.description}</p>

                    <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-earth-50 p-3 text-xs">
                      <div>
                        <span className="text-stone-500">Lot Size:</span>
                        <p className="font-bold text-stone-900">
                          {lot.quantity} {lot.unit}
                        </p>
                      </div>
                      <div>
                        <span className="text-stone-500">Mandi Benchmark:</span>
                        <p className="font-bold text-amber-700">
                          {formatINR(lot.mandiBenchmarkPrice)}/{lot.unit}
                        </p>
                      </div>
                      <div>
                        <span className="text-stone-500">Harvest:</span>
                        <p className="font-semibold text-stone-800">
                          {formatDate(lot.harvestDate)}
                        </p>
                      </div>
                      <div>
                        <span className="text-stone-500">Location:</span>
                        <p className="inline-flex items-center gap-0.5 font-semibold text-stone-800">
                          <MapPin className="h-3 w-3 text-emerald-700" />
                          {lot.district}
                        </p>
                      </div>
                    </div>

                    <p className="mt-2 text-xs font-semibold text-emerald-700">
                      Farmer saves ~{formatINR(estSaved)} vs. middleman sale
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-earth-100 pt-3">
                    <div>
                      <p className="text-xs font-bold text-stone-900">{lot.farmer?.name}</p>
                      <div className="mt-1 flex items-center gap-1.5">
                        <VerificationBadge status={lot.farmer?.verificationStatus} />
                        {lot.farmer && (
                          <TrustScorePill
                            score={lot.farmer.trustScore ?? 0}
                            onClick={() => lot.farmer && onOpenTrust(lot.farmer)}
                          />
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDemoLogin("VERIFIED_DEALER")}
                      className="rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                    >
                      Bid as Dealer
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
