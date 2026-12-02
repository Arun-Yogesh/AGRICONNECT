"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import {
  Check,
  Edit3,
  Filter,
  Gavel,
  MapPin,
  Search,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Trash2,
  X,
} from "lucide-react";
import {
  CropLotItem,
  DealItem,
  OfferItem,
  UserProfile,
} from "@/types/agriconnect";
import {
  formatDate,
  formatINR,
  getStatusBadgeStyle,
  toInputDate,
} from "@/lib/format";
import { TrustScorePill, VerificationBadge } from "./TrustBadge";
import { ConfirmModal } from "./ConfirmModal";
import { ReviewModal } from "./ReviewModal";

interface DealerDashboardProps {
  user: UserProfile;
  onRefreshUser: () => void;
  onOpenTrust: (u: Partial<UserProfile>) => void;
}

const CATEGORIES = ["ALL", "Grains", "Pulses", "Vegetables", "Fruits", "Oilseeds", "Spices"];

export function DealerDashboard({
  user,
  onRefreshUser,
  onOpenTrust,
}: DealerDashboardProps) {
  const [lots, setLots] = useState<CropLotItem[]>([]);
  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [deals, setDeals] = useState<DealItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"marketplace" | "offers" | "orders">(
    "marketplace"
  );
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [district, setDistrict] = useState("");
  const [grade, setGrade] = useState("ALL");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [minTrustScore, setMinTrustScore] = useState(0);

  // Offer Create / Edit Modal
  const [offerLot, setOfferLot] = useState<CropLotItem | null>(null);
  const [editingOffer, setEditingOffer] = useState<OfferItem | null>(null);
  const [offerPrice, setOfferPrice] = useState("");
  const [offerQty, setOfferQty] = useState("");
  const [pickupDate, setPickupDate] = useState(toInputDate());
  const [offerNotes, setOfferNotes] = useState("");
  const [savingOffer, setSavingOffer] = useState(false);

  // Withdraw / Delete confirmation
  const [withdrawTarget, setWithdrawTarget] = useState<OfferItem | null>(null);
  const [deleteDealTarget, setDeleteDealTarget] = useState<DealItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Review Modal
  const [reviewTargetDeal, setReviewTargetDeal] = useState<DealItem | null>(null);

  const showToast = (type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("status", "Available");
      if (search.trim()) params.set("search", search.trim());
      if (category !== "ALL") params.set("category", category);
      if (district.trim()) params.set("district", district.trim());
      if (grade !== "ALL") params.set("grade", grade);
      if (verifiedOnly) params.set("verifiedOnly", "true");
      if (minTrustScore > 0) params.set("minTrustScore", String(minTrustScore));

      const [lotsRes, offersRes, dealsRes] = await Promise.all([
        fetch(`/api/lots?${params.toString()}`),
        fetch("/api/offers"),
        fetch("/api/deals"),
      ]);
      const [lotsJson, offersJson, dealsJson] = await Promise.all([
        lotsRes.json(),
        offersRes.json(),
        dealsRes.json(),
      ]);
      if (lotsRes.ok) setLots(lotsJson.lots || []);
      if (offersRes.ok) setOffers(offersJson.offers || []);
      if (dealsRes.ok) setDeals(dealsJson.deals || []);
    } catch {
      showToast("err", "Failed to load marketplace data.");
    } finally {
      setLoading(false);
    }
  }, [search, category, district, grade, verifiedOnly, minTrustScore]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openNewOffer(lot: CropLotItem) {
    setEditingOffer(null);
    setOfferLot(lot);
    setOfferPrice(String(lot.askingPrice));
    setOfferQty(String(lot.quantity));
    const future = new Date();
    future.setDate(future.getDate() + 3);
    setPickupDate(future.toISOString().slice(0, 10));
    setOfferNotes("");
  }

  function openEditOffer(offer: OfferItem) {
    setOfferLot(offer.lot || null);
    setEditingOffer(offer);
    setOfferPrice(String(offer.offerPrice));
    setOfferQty(String(offer.quantity));
    setPickupDate(toInputDate(offer.pickupDate));
    setOfferNotes(offer.notes || "");
  }

  async function handleSaveOffer(e: React.FormEvent) {
    e.preventDefault();
    setSavingOffer(true);
    try {
      const res = await fetch(
        editingOffer ? `/api/offers/${editingOffer.id}` : "/api/offers",
        {
          method: editingOffer ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            editingOffer
              ? {
                  action: "EDIT",
                  offerPrice: Number(offerPrice),
                  quantity: Number(offerQty),
                  pickupDate,
                  notes: offerNotes,
                }
              : {
                  lotId: offerLot?.id,
                  offerPrice: Number(offerPrice),
                  quantity: Number(offerQty),
                  pickupDate,
                  notes: offerNotes,
                }
          ),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        showToast("err", data.error || "Failed to save offer.");
        return;
      }
      setOfferLot(null);
      setEditingOffer(null);
      showToast(
        "ok",
        editingOffer
          ? "Offer updated in SQLite!"
          : "Direct offer submitted to Farmer!"
      );
      await loadData();
      setActiveTab("offers");
    } catch {
      showToast("err", "Network error submitting offer.");
    } finally {
      setSavingOffer(false);
    }
  }

  async function handleAcceptCounter(offerId: string) {
    try {
      const res = await fetch(`/api/offers/${offerId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ACCEPT" }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("err", data.error || "Could not accept counter offer.");
        return;
      }
      showToast("ok", "Counter offer accepted! Deal created.");
      await loadData();
      setActiveTab("orders");
    } catch {
      showToast("err", "Network error accepting counter.");
    }
  }

  async function handleConfirmWithdraw() {
    if (!withdrawTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/offers/${withdrawTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("err", data.error || "Failed to withdraw offer.");
        return;
      }
      setWithdrawTarget(null);
      showToast("ok", "Offer withdrawn and deleted from database.");
      await loadData();
    } catch {
      showToast("err", "Network error withdrawing offer.");
    } finally {
      setDeleting(false);
    }
  }

  async function handleDealStatusUpdate(dealId: string, status: string) {
    try {
      const res = await fetch(`/api/deals/${dealId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("err", data.error || "Failed to update deal.");
        return;
      }
      showToast("ok", `Order marked "${status}". Trust scores updated!`);
      await loadData();
      onRefreshUser();
    } catch {
      showToast("err", "Network error updating order.");
    }
  }

  async function handleDeleteCancelledDeal() {
    if (!deleteDealTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/deals/${deleteDealTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        showToast("err", data.error || "Could not delete deal.");
        return;
      }
      setDeleteDealTarget(null);
      showToast("ok", "Cancelled deal removed.");
      await loadData();
    } catch {
      showToast("err", "Network error.");
    } finally {
      setDeleting(false);
    }
  }

  const kpis = useMemo(() => {
    const validDeals = deals.filter((d) => d.status !== "Cancelled");
    const totalSpend = validDeals.reduce((sum, d) => sum + d.totalAmount, 0);
    const activeOrders = validDeals.filter((d) => d.status !== "Completed").length;
    const pendingOffers = offers.filter(
      (o) => o.status === "Pending" || o.status === "Countered"
    ).length;
    return {
      availableLots: lots.length,
      pendingOffers,
      activeOrders,
      totalSpend,
    };
  }, [lots, offers, deals]);

  const procurementChart = useMemo(() => {
    const byCat: Record<string, number> = {};
    deals
      .filter((d) => d.status !== "Cancelled")
      .forEach((d) => {
        const cat = d.lot?.category || "Other";
        byCat[cat] = (byCat[cat] || 0) + d.totalAmount;
      });
    return Object.entries(byCat).map(([name, amount]) => ({
      category: name,
      spend: amount,
    }));
  }, [deals]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {user.verificationStatus !== "Verified" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-3.5 text-sm text-amber-900">
          <div>
            <strong>Dealer KYC Status: {user.verificationStatus}.</strong> Only Verified Dealers
            can submit direct offers. Submit your Mandi License & GSTIN in Profile & KYC and ask
            Admin to approve.
          </div>
          <VerificationBadge status={user.verificationStatus} />
        </div>
      )}

      {toast && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-semibold shadow-sm ${
            toast.type === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-rose-300 bg-rose-50 text-rose-800"
          }`}
        >
          {toast.text}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900">
            Dealer Procurement Hub — {user.businessName || user.name}
          </h1>
          <p className="text-sm text-stone-600">
            Source farm-gate produce directly from verified farmers with zero mandi middleman fees.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-800 to-emerald-700 p-5 text-white shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-emerald-100">
            <span>Direct Lots Available</span>
            <Store className="h-4 w-4 text-amber-300" />
          </div>
          <p className="mt-2 text-3xl font-extrabold">{kpis.availableLots}</p>
          <p className="mt-1 text-xs text-emerald-100">Matching your active filters</p>
        </div>

        <div className="rounded-2xl border border-earth-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-stone-500">
            <span>Active Sent Offers</span>
            <Gavel className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-stone-900">{kpis.pendingOffers}</p>
          <p className="mt-1 text-xs text-stone-500">{offers.length} total bids placed</p>
        </div>

        <div className="rounded-2xl border border-earth-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-stone-500">
            <span>Total Direct Sourcing</span>
            <ShoppingBag className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-stone-900">
            {formatINR(kpis.totalSpend)}
          </p>
          <p className="mt-1 text-xs text-stone-500">{kpis.activeOrders} active pickups</p>
        </div>

        <div className="rounded-2xl border border-earth-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-stone-500">
            <span>Dealer Trust Score</span>
            <ShieldCheck className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <p className="text-3xl font-extrabold text-emerald-700">{user.trustScore}</p>
            <span className="text-sm text-stone-400">/ 100</span>
          </div>
          <button
            type="button"
            onClick={() => onOpenTrust(user)}
            className="mt-1 text-xs font-semibold text-emerald-700 underline"
          >
            Inspect Trust Breakdown
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-earth-200 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab("marketplace")}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === "marketplace"
              ? "bg-emerald-700 text-white shadow-sm"
              : "bg-white text-stone-700 border border-earth-200 hover:bg-earth-50"
          }`}
        >
          Browse Crop Marketplace ({lots.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("offers")}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === "offers"
              ? "bg-emerald-700 text-white shadow-sm"
              : "bg-white text-stone-700 border border-earth-200 hover:bg-earth-50"
          }`}
        >
          Sent Offers ({offers.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("orders")}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === "orders"
              ? "bg-emerald-700 text-white shadow-sm"
              : "bg-white text-stone-700 border border-earth-200 hover:bg-earth-50"
          }`}
        >
          My Orders & Farmer Reviews ({deals.length})
        </button>
      </div>

      {/* TAB 1: MARKETPLACE */}
      {activeTab === "marketplace" && (
        <div className="space-y-5">
          {/* Filter Bar */}
          <div className="rounded-2xl border border-earth-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stone-500">
              <Filter className="h-3.5 w-3.5 text-emerald-700" /> Filter Crop Lots
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <div className="relative lg:col-span-2">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search crop, farmer, description..."
                  className="w-full rounded-xl border border-stone-300 pl-9 pr-3 py-2 text-sm"
                />
              </div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c === "ALL" ? "All Categories" : c}
                  </option>
                ))}
              </select>
              <input
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="District (e.g. Nashik)"
                className="rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
              >
                <option value="ALL">All Grades</option>
                <option value="A">Grade A</option>
                <option value="B">Grade B</option>
                <option value="C">Grade C</option>
              </select>
              <select
                value={minTrustScore}
                onChange={(e) => setMinTrustScore(Number(e.target.value))}
                className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
              >
                <option value={0}>Any Trust Score</option>
                <option value={40}>Trust 40+</option>
                <option value={60}>Trust 60+</option>
                <option value={80}>Trust 80+</option>
              </select>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-emerald-900">
                <input
                  type="checkbox"
                  checked={verifiedOnly}
                  onChange={(e) => setVerifiedOnly(e.target.checked)}
                  className="h-4 w-4 rounded border-stone-300 text-emerald-700"
                />
                Verified Farmers Only
              </label>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCategory("ALL");
                  setDistrict("");
                  setGrade("ALL");
                  setVerifiedOnly(false);
                  setMinTrustScore(0);
                }}
                className="text-xs font-semibold text-stone-500 hover:text-stone-900 underline"
              >
                Reset All Filters
              </button>
            </div>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-earth-200 bg-white p-10 text-center text-sm text-stone-500">
              Loading crop lots...
            </div>
          ) : lots.length === 0 ? (
            <div className="rounded-2xl border border-earth-200 bg-white p-10 text-center text-sm text-stone-500">
              No available crop lots match your filters.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {lots.map((lot) => (
                <div
                  key={lot.id}
                  className="flex flex-col justify-between rounded-2xl border border-earth-200 bg-white p-5 shadow-sm transition hover:border-emerald-300 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="rounded-md bg-earth-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-earth-800">
                          {lot.category} • Grade {lot.grade}
                        </span>
                        <h3 className="mt-1.5 text-lg font-extrabold text-stone-900">
                          {lot.cropName}
                        </h3>
                      </div>
                      <span className="rounded-xl bg-emerald-50 px-3 py-1 text-right">
                        <span className="block text-base font-extrabold text-emerald-700">
                          {formatINR(lot.askingPrice)}
                        </span>
                        <span className="block text-[11px] text-stone-500">per {lot.unit}</span>
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-stone-600 line-clamp-2">{lot.description}</p>

                    <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-earth-50 p-3 text-xs">
                      <div>
                        <span className="text-stone-500">Available Qty:</span>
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
                        <span className="text-stone-500">Harvest Date:</span>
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

                    {lot.farmer && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-earth-100 pt-3">
                        <div>
                          <p className="text-xs font-bold text-stone-900">{lot.farmer.name}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <VerificationBadge status={lot.farmer.verificationStatus} />
                            <TrustScorePill
                              score={lot.farmer.trustScore ?? 0}
                              onClick={() => lot.farmer && onOpenTrust(lot.farmer)}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => openNewOffer(lot)}
                    disabled={user.verificationStatus !== "Verified"}
                    className="mt-4 w-full rounded-xl bg-emerald-700 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-stone-300"
                  >
                    {user.verificationStatus === "Verified"
                      ? "Place Direct Offer"
                      : "KYC Verification Required to Bid"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SENT OFFERS */}
      {activeTab === "offers" && (
        <div className="space-y-4">
          {offers.length === 0 ? (
            <div className="rounded-2xl border border-earth-200 bg-white p-10 text-center text-sm text-stone-500">
              You have not sent any offers yet. Browse the marketplace to place a direct offer.
            </div>
          ) : (
            offers.map((offer) => (
              <div
                key={offer.id}
                className="rounded-2xl border border-earth-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-stone-900">
                        {offer.lot?.cropName} — {offer.quantity} {offer.lot?.unit}
                      </h3>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeStyle(
                          offer.status
                        )}`}
                      >
                        {offer.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                      Farmer: <strong>{offer.lot?.farmer?.name}</strong> •{" "}
                      {offer.lot?.district} • Pickup Date: {formatDate(offer.pickupDate)}
                    </p>
                    {offer.notes && (
                      <p className="mt-2 text-sm text-stone-600">Note: {offer.notes}</p>
                    )}
                    {offer.status === "Countered" && offer.counterPrice && (
                      <div className="mt-2 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-900">
                        <strong>Farmer Countered at {formatINR(offer.counterPrice)}/{offer.lot?.unit}</strong>
                        {offer.counterNotes && (
                          <p className="text-xs text-sky-800">{offer.counterNotes}</p>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="text-right">
                    <p className="text-xl font-extrabold text-emerald-700">
                      {formatINR(offer.offerPrice)}/{offer.lot?.unit}
                    </p>
                    <p className="text-xs text-stone-500">
                      Total: {formatINR(offer.offerPrice * offer.quantity)}
                    </p>
                  </div>
                </div>

                {offer.status !== "Accepted" && (
                  <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-earth-100 pt-3">
                    {offer.status === "Countered" && (
                      <button
                        type="button"
                        onClick={() => handleAcceptCounter(offer.id)}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                      >
                        <Check className="h-3.5 w-3.5" /> Accept Farmer Counter
                      </button>
                    )}
                    {(offer.status === "Pending" || offer.status === "Countered") && (
                      <button
                        type="button"
                        onClick={() => openEditOffer(offer)}
                        className="inline-flex items-center gap-1 rounded-xl border border-stone-300 px-3.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Edit Offer
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setWithdrawTarget(offer)}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Withdraw / Delete
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: ORDERS & REVIEWS */}
      {activeTab === "orders" && (
        <div className="space-y-6">
          {procurementChart.length > 0 && (
            <div className="rounded-2xl border border-earth-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 text-base font-bold text-stone-900">
                Direct Procurement Spend by Category (₹)
              </h2>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={procurementChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5d5bc" />
                    <XAxis dataKey="category" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="spend" name="Total Spend (₹)" fill="#047857" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {deals.length === 0 ? (
            <div className="rounded-2xl border border-earth-200 bg-white p-10 text-center text-sm text-stone-500">
              No active or completed orders yet.
            </div>
          ) : (
            deals.map((deal) => {
              const myReview = deal.reviews?.find((r) => r.reviewerId === user.id);
              return (
                <div
                  key={deal.id}
                  className="rounded-2xl border border-earth-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-stone-900">
                          {deal.lot?.cropName} — {deal.quantity} {deal.unit}
                        </h3>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeStyle(
                            deal.status
                          )}`}
                        >
                          {deal.status}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-stone-600">
                        <span>
                          Farmer: <strong className="text-stone-900">{deal.farmer?.name}</strong>
                        </span>
                        <VerificationBadge status={deal.farmer?.verificationStatus} />
                        {deal.farmer && (
                          <TrustScorePill
                            score={deal.farmer.trustScore ?? 0}
                            onClick={() => deal.farmer && onOpenTrust(deal.farmer)}
                          />
                        )}
                      </div>
                      <p className="mt-1.5 text-xs text-stone-500">
                        Pickup: {formatDate(deal.pickupDate)}
                        {deal.paymentRef ? ` • Payment Ref: ${deal.paymentRef}` : ""}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-xl font-extrabold text-stone-900">
                        {formatINR(deal.totalAmount)}
                      </p>
                      <p className="text-xs text-stone-500">
                        @ {formatINR(deal.agreedPrice)}/{deal.unit}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-earth-100 pt-3">
                    <div className="text-xs text-stone-500">
                      {myReview ? (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-800">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                          Your rating: {myReview.overallRating.toFixed(1)}/5 — &ldquo;
                          {myReview.comment}&rdquo;
                        </span>
                      ) : (
                        <span>Once picked up/completed, you can rate this farmer.</span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {deal.status === "Accepted" && (
                        <button
                          type="button"
                          onClick={() => handleDealStatusUpdate(deal.id, "Picked Up & Paid")}
                          className="rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                        >
                          Confirm Pickup & Payment
                        </button>
                      )}
                      {deal.status === "Picked Up & Paid" && (
                        <button
                          type="button"
                          onClick={() => handleDealStatusUpdate(deal.id, "Completed")}
                          className="rounded-xl bg-emerald-700 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                        >
                          Mark Order Completed
                        </button>
                      )}
                      {(deal.status === "Completed" || deal.status === "Picked Up & Paid") && (
                        <button
                          type="button"
                          onClick={() => setReviewTargetDeal(deal)}
                          className="inline-flex items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                        >
                          <Star className="h-3.5 w-3.5" />
                          {myReview ? "Edit Farmer Review" : "Rate Farmer"}
                        </button>
                      )}
                      {deal.status === "Cancelled" && (
                        <button
                          type="button"
                          onClick={() => setDeleteDealTarget(deal)}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete Cancelled
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* PLACE / EDIT OFFER MODAL */}
      {(offerLot || editingOffer) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-earth-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-earth-200 bg-emerald-800 px-6 py-4 text-white rounded-t-2xl">
              <div>
                <h3 className="text-lg font-bold">
                  {editingOffer ? "Edit Sent Offer" : "Place Direct Farm-Gate Offer"}
                </h3>
                <p className="text-xs text-emerald-100">
                  {offerLot?.cropName || editingOffer?.lot?.cropName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOfferLot(null);
                  setEditingOffer(null);
                }}
                className="rounded-lg p-1 text-emerald-100 hover:bg-white/15"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveOffer} className="space-y-4 p-6">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Offer Price (₹/{offerLot?.unit || editingOffer?.lot?.unit}) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={offerPrice}
                    onChange={(e) => setOfferPrice(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Quantity ({offerLot?.unit || editingOffer?.lot?.unit}) *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    max={offerLot?.quantity || editingOffer?.lot?.quantity}
                    required
                    value={offerQty}
                    onChange={(e) => setOfferQty(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  Proposed Pickup Date *
                </label>
                <input
                  type="date"
                  required
                  value={pickupDate}
                  onChange={(e) => setPickupDate(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  Logistics & Payment Notes
                </label>
                <textarea
                  rows={2}
                  value={offerNotes}
                  onChange={(e) => setOfferNotes(e.target.value)}
                  placeholder="e.g. Digital weighbridge check + instant RTGS before truck dispatch..."
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setOfferLot(null);
                    setEditingOffer(null);
                  }}
                  className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingOffer}
                  className="rounded-xl bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  {savingOffer
                    ? "Saving..."
                    : editingOffer
                      ? "Update Offer"
                      : "Submit Direct Offer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(withdrawTarget)}
        title="Withdraw & Delete Offer?"
        message={`Withdraw your offer on "${withdrawTarget?.lot?.cropName}"? This will remove it from SQLite.`}
        confirmLabel="Withdraw Offer"
        loading={deleting}
        onConfirm={handleConfirmWithdraw}
        onCancel={() => setWithdrawTarget(null)}
      />

      <ConfirmModal
        open={Boolean(deleteDealTarget)}
        title="Delete Cancelled Order?"
        message="Permanently delete this cancelled order draft?"
        confirmLabel="Delete Order"
        loading={deleting}
        onConfirm={handleDeleteCancelledDeal}
        onCancel={() => setDeleteDealTarget(null)}
      />

      <ReviewModal
        open={Boolean(reviewTargetDeal)}
        deal={reviewTargetDeal}
        existingReview={reviewTargetDeal?.reviews?.find((r) => r.reviewerId === user.id) || null}
        targetName={reviewTargetDeal?.farmer?.name || "Farmer"}
        onClose={() => setReviewTargetDeal(null)}
        onSaved={() => {
          loadData();
          showToast("ok", "Farmer review saved & Trust Score recalculated!");
        }}
      />
    </div>
  );
}
