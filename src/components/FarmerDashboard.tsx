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
  Legend,
} from "recharts";
import {
  Check,
  Edit3,
  IndianRupee,
  MessageSquarePlus,
  Package,
  Plus,
  Sprout,
  Star,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";
import {
  CropLotItem,
  DealItem,
  OfferItem,
  UserProfile,
} from "@/types/agriconnect";
import {
  estimateProfitSaved,
  formatDate,
  formatINR,
  getMiddlemanNetRate,
  getStatusBadgeStyle,
  toInputDate,
} from "@/lib/format";
import { TrustScorePill, VerificationBadge } from "./TrustBadge";
import { ConfirmModal } from "./ConfirmModal";
import { ReviewModal } from "./ReviewModal";

interface FarmerDashboardProps {
  user: UserProfile;
  onRefreshUser: () => void;
  onOpenTrust: (u: Partial<UserProfile>) => void;
}

const CATEGORIES = ["Grains", "Pulses", "Vegetables", "Fruits", "Oilseeds", "Spices"];
const UNITS = ["Quintal", "Kg", "Ton"];
const GRADES = ["A", "B", "C"];

export function FarmerDashboard({
  user,
  onRefreshUser,
  onOpenTrust,
}: FarmerDashboardProps) {
  const [lots, setLots] = useState<CropLotItem[]>([]);
  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [deals, setDeals] = useState<DealItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"listings" | "offers" | "deals">("listings");
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Lot modal state
  const [lotModalOpen, setLotModalOpen] = useState(false);
  const [editingLot, setEditingLot] = useState<CropLotItem | null>(null);
  const [cropName, setCropName] = useState("");
  const [category, setCategory] = useState("Vegetables");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("Quintal");
  const [grade, setGrade] = useState("A");
  const [harvestDate, setHarvestDate] = useState(toInputDate());
  const [mandiBenchmarkPrice, setMandiBenchmarkPrice] = useState("");
  const [askingPrice, setAskingPrice] = useState("");
  const [district, setDistrict] = useState(user.district);
  const [description, setDescription] = useState("");
  const [lotStatus, setLotStatus] = useState("Available");
  const [savingLot, setSavingLot] = useState(false);

  // Delete confirmations
  const [deleteLotTarget, setDeleteLotTarget] = useState<CropLotItem | null>(null);
  const [deleteDealTarget, setDeleteDealTarget] = useState<DealItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Counter offer modal
  const [counterTarget, setCounterTarget] = useState<OfferItem | null>(null);
  const [counterPrice, setCounterPrice] = useState("");
  const [counterNotes, setCounterNotes] = useState("");

  // Deal payment ref modal/inline
  const [paymentModalDeal, setPaymentModalDeal] = useState<DealItem | null>(null);
  const [paymentRef, setPaymentRef] = useState("");

  // Review modal
  const [reviewTargetDeal, setReviewTargetDeal] = useState<DealItem | null>(null);

  const showToast = (type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [lotsRes, offersRes, dealsRes] = await Promise.all([
        fetch(`/api/lots?farmerId=${user.id}&includeAll=true`),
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
      showToast("err", "Failed to load farmer data.");
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openCreateLot() {
    setEditingLot(null);
    setCropName("");
    setCategory("Vegetables");
    setQuantity("");
    setUnit("Quintal");
    setGrade("A");
    setHarvestDate(toInputDate());
    setMandiBenchmarkPrice("");
    setAskingPrice("");
    setDistrict(user.district);
    setDescription("");
    setLotStatus("Available");
    setLotModalOpen(true);
  }

  function openEditLot(lot: CropLotItem) {
    setEditingLot(lot);
    setCropName(lot.cropName);
    setCategory(lot.category);
    setQuantity(String(lot.quantity));
    setUnit(lot.unit);
    setGrade(lot.grade);
    setHarvestDate(toInputDate(lot.harvestDate));
    setMandiBenchmarkPrice(String(lot.mandiBenchmarkPrice));
    setAskingPrice(String(lot.askingPrice));
    setDistrict(lot.district);
    setDescription(lot.description);
    setLotStatus(lot.status);
    setLotModalOpen(true);
  }

  async function handleSaveLot(e: React.FormEvent) {
    e.preventDefault();
    setSavingLot(true);
    try {
      const payload = {
        cropName,
        category,
        quantity: Number(quantity),
        unit,
        grade,
        harvestDate,
        mandiBenchmarkPrice: Number(mandiBenchmarkPrice),
        askingPrice: Number(askingPrice),
        district,
        description,
        ...(editingLot ? { status: lotStatus } : {}),
      };
      const res = await fetch(
        editingLot ? `/api/lots/${editingLot.id}` : "/api/lots",
        {
          method: editingLot ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        showToast("err", data.error || "Could not save crop lot.");
        return;
      }
      setLotModalOpen(false);
      showToast("ok", editingLot ? "Crop lot updated!" : "New crop lot published!");
      await loadData();
    } catch {
      showToast("err", "Network error saving crop lot.");
    } finally {
      setSavingLot(false);
    }
  }

  async function handleConfirmDeleteLot() {
    if (!deleteLotTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/lots/${deleteLotTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("err", data.error || "Cannot delete crop lot.");
        return;
      }
      setDeleteLotTarget(null);
      showToast("ok", "Crop lot removed from database.");
      await loadData();
    } catch {
      showToast("err", "Network error deleting crop lot.");
    } finally {
      setDeleting(false);
    }
  }

  async function handleOfferAction(
    offerId: string,
    action: "ACCEPT" | "REJECT" | "COUNTER",
    extra?: { counterPrice?: number; counterNotes?: string }
  ) {
    try {
      const res = await fetch(`/api/offers/${offerId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("err", data.error || "Offer action failed.");
        return;
      }
      setCounterTarget(null);
      showToast(
        "ok",
        action === "ACCEPT"
          ? "Offer accepted! Persistent Deal created."
          : action === "COUNTER"
            ? "Counter offer sent to dealer."
            : "Offer rejected."
      );
      await loadData();
      if (action === "ACCEPT") {
        setActiveTab("deals");
      }
    } catch {
      showToast("err", "Network error processing offer.");
    }
  }

  async function handleDealStatusUpdate(
    dealId: string,
    status: string,
    ref?: string
  ) {
    try {
      const res = await fetch(`/api/deals/${dealId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          ...(ref ? { paymentRef: ref } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("err", data.error || "Failed to update deal.");
        return;
      }
      setPaymentModalDeal(null);
      setPaymentRef("");
      showToast("ok", `Deal updated to "${status}". Trust scores recalculated!`);
      await loadData();
      onRefreshUser();
    } catch {
      showToast("err", "Network error updating deal.");
    }
  }

  async function handleDeleteCancelledDeal() {
    if (!deleteDealTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/deals/${deleteDealTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("err", data.error || "Failed to remove deal.");
        return;
      }
      setDeleteDealTarget(null);
      showToast("ok", "Cancelled deal removed.");
      await loadData();
    } catch {
      showToast("err", "Network error removing deal.");
    } finally {
      setDeleting(false);
    }
  }

  // KPI Metrics
  const kpis = useMemo(() => {
    const validDeals = deals.filter((d) => d.status !== "Cancelled");
    const totalRevenue = validDeals.reduce((sum, d) => sum + d.totalAmount, 0);
    const totalProfitSaved = validDeals.reduce((sum, d) => sum + d.profitSaved, 0);
    const completedDeals = validDeals.filter((d) => d.status === "Completed").length;
    const activeLotsCount = lots.filter((l) => l.status === "Available").length;
    const pendingOffersCount = offers.filter((o) => o.status === "Pending").length;
    return {
      totalRevenue,
      totalProfitSaved,
      completedDeals,
      activeLotsCount,
      pendingOffersCount,
    };
  }, [deals, lots, offers]);

  const chartData = useMemo(() => {
    return lots.slice(0, 6).map((lot) => ({
      name: lot.cropName.length > 14 ? lot.cropName.slice(0, 14) + "…" : lot.cropName,
      MiddlemanNet: getMiddlemanNetRate(lot.mandiBenchmarkPrice),
      MandiRate: lot.mandiBenchmarkPrice,
      DirectAsking: lot.askingPrice,
    }));
  }, [lots]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Verification Notice for Pending/Unverified */}
      {user.verificationStatus !== "Verified" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-3.5 text-sm text-amber-900">
          <div>
            <strong>KYC Status: {user.verificationStatus}.</strong> You can list crops right now,
            and once Admin verifies your Kisan ID you earn <strong>+20 Trust Score points</strong>{" "}
            and appear in &ldquo;Verified Farmers Only&rdquo; filters.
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

      {/* Header + Primary CTA */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900">
            Farmer Dashboard — {user.name}
          </h1>
          <p className="text-sm text-stone-600">
            Sell directly at farm gate, compare vs. mandi middleman rates, and manage offers.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateLot}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-800 transition"
        >
          <Plus className="h-4 w-4" />
          Post New Crop Lot
        </button>
      </div>

      {/* Profit Saved vs Middleman KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-800 to-emerald-700 p-5 text-white shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-emerald-100">
            <span>Profit Saved vs. Middleman</span>
            <TrendingUp className="h-4 w-4 text-amber-300" />
          </div>
          <p className="mt-2 text-3xl font-extrabold">{formatINR(kpis.totalProfitSaved)}</p>
          <p className="mt-1 text-xs text-emerald-100">
            Extra earnings vs. 12% mandi arhatiya deduction
          </p>
        </div>

        <div className="rounded-2xl border border-earth-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-stone-500">
            <span>Direct Deal Revenue</span>
            <IndianRupee className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-stone-900">
            {formatINR(kpis.totalRevenue)}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Across {kpis.completedDeals} completed & active deals
          </p>
        </div>

        <div className="rounded-2xl border border-earth-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-stone-500">
            <span>Active Lots & Bids</span>
            <Package className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-stone-900">
            {kpis.activeLotsCount}{" "}
            <span className="text-base font-semibold text-stone-500">lots</span>
          </p>
          <p className="mt-1 text-xs font-medium text-amber-700">
            {kpis.pendingOffersCount} pending dealer offers waiting
          </p>
        </div>

        <div className="rounded-2xl border border-earth-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-stone-500">
            <span>Farmer Trust Score</span>
            <Sprout className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <p className="text-3xl font-extrabold text-emerald-700">{user.trustScore}</p>
            <span className="text-sm text-stone-400">/ 100</span>
          </div>
          <button
            type="button"
            onClick={() => onOpenTrust(user)}
            className="mt-1 text-xs font-semibold text-emerald-700 underline hover:text-emerald-900"
          >
            View score breakdown ({user.reviewsCount} reviews)
          </button>
        </div>
      </div>

      {/* Price Advantage Chart */}
      {chartData.length > 0 && (
        <div className="rounded-2xl border border-earth-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-stone-900">
                Direct Price Advantage vs. Mandi & Middleman Net Payout (₹ / unit)
              </h2>
              <p className="text-xs text-stone-500">
                Middleman Net deducts ~12% mandi commission & handling fees from Mandi Benchmark.
              </p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5d5bc" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="MiddlemanNet" name="Middleman Net (₹)" fill="#c29860" radius={[4, 4, 0, 0]} />
                <Bar dataKey="MandiRate" name="Mandi Benchmark (₹)" fill="#d97706" radius={[4, 4, 0, 0]} />
                <Bar dataKey="DirectAsking" name="Your Direct Price (₹)" fill="#047857" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-earth-200 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab("listings")}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === "listings"
              ? "bg-emerald-700 text-white shadow-sm"
              : "bg-white text-stone-700 border border-earth-200 hover:bg-earth-50"
          }`}
        >
          My Listings ({lots.length})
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
          Incoming Offers ({offers.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("deals")}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === "deals"
              ? "bg-emerald-700 text-white shadow-sm"
              : "bg-white text-stone-700 border border-earth-200 hover:bg-earth-50"
          }`}
        >
          Deals & Dealer Reviews ({deals.length})
        </button>
      </div>

      {/* TAB 1: MY LISTINGS */}
      {activeTab === "listings" && (
        <div className="rounded-2xl border border-earth-200 bg-white shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-stone-500">Loading your crop lots...</div>
          ) : lots.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-base font-semibold text-stone-700">No crop lots posted yet.</p>
              <p className="mt-1 text-sm text-stone-500">
                Click &ldquo;Post New Crop Lot&rdquo; to publish directly to verified dealers.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-earth-200 bg-earth-50 text-xs font-bold uppercase tracking-wider text-stone-600">
                  <tr>
                    <th className="px-4 py-3">Crop & Grade</th>
                    <th className="px-4 py-3">Quantity</th>
                    <th className="px-4 py-3">Mandi vs Direct</th>
                    <th className="px-4 py-3">Est. Extra Profit</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Offers</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-earth-100">
                  {lots.map((lot) => {
                    const estProfit = estimateProfitSaved(
                      lot.askingPrice,
                      lot.mandiBenchmarkPrice,
                      lot.quantity
                    );
                    const activeOffers = (lot.offers || []).filter(
                      (o) => o.status === "Pending" || o.status === "Countered"
                    ).length;

                    return (
                      <tr key={lot.id} className="hover:bg-earth-50/40">
                        <td className="px-4 py-3.5">
                          <p className="font-bold text-stone-900">{lot.cropName}</p>
                          <p className="text-xs text-stone-500">
                            {lot.category} • Grade {lot.grade} • {lot.district} • Harvest{" "}
                            {formatDate(lot.harvestDate)}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-stone-800">
                          {lot.quantity} {lot.unit}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-bold text-emerald-700">
                            {formatINR(lot.askingPrice)}/{lot.unit}
                          </p>
                          <p className="text-xs text-stone-500">
                            Mandi: {formatINR(lot.mandiBenchmarkPrice)}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-amber-700">
                          +{formatINR(estProfit)}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeStyle(
                              lot.status
                            )}`}
                          >
                            {lot.status}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <button
                            type="button"
                            onClick={() => setActiveTab("offers")}
                            className="rounded-lg bg-earth-100 px-2.5 py-1 text-xs font-semibold text-earth-800 hover:bg-earth-200"
                          >
                            {activeOffers} active / {(lot.offers || []).length} total
                          </button>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {lot.status !== "Sold" && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openEditLot(lot)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                                >
                                  <Edit3 className="h-3.5 w-3.5" /> Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteLotTarget(lot)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" /> Delete
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: INCOMING OFFERS */}
      {activeTab === "offers" && (
        <div className="space-y-4">
          {offers.length === 0 ? (
            <div className="rounded-2xl border border-earth-200 bg-white p-10 text-center text-sm text-stone-500">
              No offers received yet. Dealers can bid on your Available crop lots.
            </div>
          ) : (
            offers.map((offer) => {
              const estSaved = offer.lot
                ? estimateProfitSaved(
                    offer.offerPrice,
                    offer.lot.mandiBenchmarkPrice,
                    offer.quantity
                  )
                : 0;
              return (
                <div
                  key={offer.id}
                  className="rounded-2xl border border-earth-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-stone-900">
                          {offer.lot?.cropName} ({offer.quantity} {offer.lot?.unit})
                        </h3>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeStyle(
                            offer.status
                          )}`}
                        >
                          {offer.status}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-stone-600">
                        <span className="font-semibold text-stone-900">
                          {offer.dealer?.businessName || offer.dealer?.name}
                        </span>
                        <VerificationBadge status={offer.dealer?.verificationStatus} />
                        {offer.dealer && (
                          <TrustScorePill
                            score={offer.dealer.trustScore ?? 0}
                            onClick={() => offer.dealer && onOpenTrust(offer.dealer)}
                          />
                        )}
                        <span>• {offer.dealer?.district}</span>
                      </div>
                      {offer.notes && (
                        <p className="mt-2 text-sm text-stone-600">
                          <span className="font-semibold">Dealer Note:</span> {offer.notes}
                        </p>
                      )}
                      {offer.counterPrice && (
                        <p className="mt-1 text-sm font-medium text-sky-800">
                          Your Counter: {formatINR(offer.counterPrice)}/{offer.lot?.unit}{" "}
                          {offer.counterNotes ? `— "${offer.counterNotes}"` : ""}
                        </p>
                      )}
                    </div>

                    <div className="text-right">
                      <p className="text-xl font-extrabold text-emerald-700">
                        {formatINR(offer.offerPrice)}{" "}
                        <span className="text-xs font-medium text-stone-500">
                          / {offer.lot?.unit}
                        </span>
                      </p>
                      <p className="text-xs text-stone-500">
                        Total: {formatINR(offer.offerPrice * offer.quantity)} • Pickup:{" "}
                        {formatDate(offer.pickupDate)}
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-amber-700">
                        Saves +{formatINR(estSaved)} vs. middleman
                      </p>
                    </div>
                  </div>

                  {(offer.status === "Pending" || offer.status === "Countered") &&
                    offer.lot?.status === "Available" && (
                      <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-earth-100 pt-3">
                        <button
                          type="button"
                          onClick={() => handleOfferAction(offer.id, "REJECT")}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          <X className="h-3.5 w-3.5" /> Reject
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCounterTarget(offer);
                            setCounterPrice(
                              String(offer.counterPrice || offer.lot?.askingPrice || offer.offerPrice)
                            );
                            setCounterNotes(offer.counterNotes || "");
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-sky-300 bg-sky-50 px-3.5 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100"
                        >
                          <MessageSquarePlus className="h-3.5 w-3.5" /> Counter Offer
                        </button>
                        {offer.status === "Pending" && (
                          <button
                            type="button"
                            onClick={() => handleOfferAction(offer.id, "ACCEPT")}
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                          >
                            <Check className="h-3.5 w-3.5" /> Accept & Create Deal
                          </button>
                        )}
                      </div>
                    )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 3: DEALS & REVIEWS */}
      {activeTab === "deals" && (
        <div className="space-y-4">
          {deals.length === 0 ? (
            <div className="rounded-2xl border border-earth-200 bg-white p-10 text-center text-sm text-stone-500">
              No deals yet. Accept an incoming offer to create a persistent Deal.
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
                          Dealer:{" "}
                          <strong className="text-stone-900">
                            {deal.dealer?.businessName || deal.dealer?.name}
                          </strong>
                        </span>
                        <VerificationBadge status={deal.dealer?.verificationStatus} />
                        {deal.dealer && (
                          <TrustScorePill
                            score={deal.dealer.trustScore ?? 0}
                            onClick={() => deal.dealer && onOpenTrust(deal.dealer)}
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
                        @ {formatINR(deal.agreedPrice)}/{deal.unit} (Mandi:{" "}
                        {formatINR(deal.mandiBenchmarkPrice)})
                      </p>
                      <p className="mt-0.5 text-xs font-bold text-emerald-700">
                        Profit Saved: +{formatINR(deal.profitSaved)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-earth-100 pt-3">
                    <div className="text-xs text-stone-500">
                      {myReview ? (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-800">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                          You rated {myReview.overallRating.toFixed(1)}/5: &ldquo;{myReview.comment}
                          &rdquo;
                        </span>
                      ) : (
                        <span>Complete pickup & payment to rate this dealer.</span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {deal.status === "Accepted" && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setPaymentModalDeal(deal);
                              setPaymentRef(deal.paymentRef || "");
                            }}
                            className="rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                          >
                            Mark Picked Up & Paid
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDealStatusUpdate(deal.id, "Cancelled")}
                            className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            Cancel Deal
                          </button>
                        </>
                      )}

                      {deal.status === "Picked Up & Paid" && (
                        <button
                          type="button"
                          onClick={() => handleDealStatusUpdate(deal.id, "Completed")}
                          className="rounded-xl bg-emerald-700 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                        >
                          Mark Completed
                        </button>
                      )}

                      {(deal.status === "Completed" || deal.status === "Picked Up & Paid") && (
                        <button
                          type="button"
                          onClick={() => setReviewTargetDeal(deal)}
                          className="inline-flex items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                        >
                          <Star className="h-3.5 w-3.5" />
                          {myReview ? "Edit Dealer Review" : "Rate Dealer"}
                        </button>
                      )}

                      {deal.status === "Cancelled" && (
                        <button
                          type="button"
                          onClick={() => setDeleteDealTarget(deal)}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete Cancelled Draft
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

      {/* CREATE / EDIT CROP LOT MODAL */}
      {lotModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-earth-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-earth-200 bg-emerald-800 px-6 py-4 text-white">
              <h3 className="text-lg font-bold">
                {editingLot ? "Edit Crop Lot" : "Post New Crop Lot"}
              </h3>
              <button
                type="button"
                onClick={() => setLotModalOpen(false)}
                className="rounded-lg p-1 text-emerald-100 hover:bg-white/15"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLot} className="space-y-4 p-6">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Crop Name *
                  </label>
                  <input
                    required
                    value={cropName}
                    onChange={(e) => setCropName(e.target.value)}
                    placeholder="e.g. Red Nashik Onion"
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Quantity *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="40"
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-stone-600">Unit</label>
                    <select
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
                    >
                      {UNITS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-stone-600">Grade</label>
                    <select
                      value={grade}
                      onChange={(e) => setGrade(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
                    >
                      {GRADES.map((g) => (
                        <option key={g} value={g}>
                          Grade {g}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Mandi Benchmark Price (₹/{unit}) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={mandiBenchmarkPrice}
                    onChange={(e) => setMandiBenchmarkPrice(e.target.value)}
                    placeholder="2100"
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Direct Asking Price (₹/{unit}) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={askingPrice}
                    onChange={(e) => setAskingPrice(e.target.value)}
                    placeholder="2350"
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Harvest Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={harvestDate}
                    onChange={(e) => setHarvestDate(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    District *
                  </label>
                  <input
                    required
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {editingLot && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Listing Status
                  </label>
                  <select
                    value={lotStatus}
                    onChange={(e) => setLotStatus(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="Available">Available</option>
                    <option value="Reserved">Reserved</option>
                    <option value="Sold">Sold</option>
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  Quality & Packaging Description *
                </label>
                <textarea
                  required
                  rows={3}
                  minLength={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe moisture %, sorting, bag size, and farm-gate loading readiness..."
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setLotModalOpen(false)}
                  className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingLot}
                  className="rounded-xl bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  {savingLot ? "Saving..." : editingLot ? "Save Lot Changes" : "Publish Crop Lot"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* COUNTER OFFER MODAL */}
      {counterTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-earth-200 bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-stone-900">
              Counter Offer — {counterTarget.lot?.cropName}
            </h3>
            <p className="mt-1 text-xs text-stone-500">
              Dealer offered {formatINR(counterTarget.offerPrice)}/{counterTarget.lot?.unit}
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  Your Counter Price (₹/{counterTarget.lot?.unit})
                </label>
                <input
                  type="number"
                  min="1"
                  value={counterPrice}
                  onChange={(e) => setCounterPrice(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  Counter Notes
                </label>
                <textarea
                  rows={2}
                  value={counterNotes}
                  onChange={(e) => setCounterNotes(e.target.value)}
                  placeholder="Explain quality/grade terms..."
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCounterTarget(null)}
                className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() =>
                  handleOfferAction(counterTarget.id, "COUNTER", {
                    counterPrice: Number(counterPrice),
                    counterNotes,
                  })
                }
                className="rounded-xl bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800"
              >
                Send Counter
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PAYMENT REF MODAL */}
      {paymentModalDeal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-earth-200 bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-stone-900">Confirm Pickup & Payment</h3>
            <p className="mt-1 text-xs text-stone-500">
              Record UPI / NEFT / RTGS reference for {paymentModalDeal.lot?.cropName}.
            </p>
            <input
              value={paymentRef}
              onChange={(e) => setPaymentRef(e.target.value)}
              placeholder="e.g. NEFT-HDFC-884120"
              className="mt-4 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPaymentModalDeal(null)}
                className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() =>
                  handleDealStatusUpdate(
                    paymentModalDeal.id,
                    "Picked Up & Paid",
                    paymentRef
                  )
                }
                className="rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
              >
                Confirm Picked Up & Paid
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteLotTarget)}
        title="Delete Crop Lot?"
        message={`Permanently delete "${deleteLotTarget?.cropName}" (${deleteLotTarget?.quantity} ${deleteLotTarget?.unit}) and any pending offers from SQLite?`}
        confirmLabel="Delete Lot"
        loading={deleting}
        onConfirm={handleConfirmDeleteLot}
        onCancel={() => setDeleteLotTarget(null)}
      />

      <ConfirmModal
        open={Boolean(deleteDealTarget)}
        title="Delete Cancelled Deal?"
        message="Remove this cancelled deal draft permanently from your deal history?"
        confirmLabel="Delete Deal"
        loading={deleting}
        onConfirm={handleDeleteCancelledDeal}
        onCancel={() => setDeleteDealTarget(null)}
      />

      <ReviewModal
        open={Boolean(reviewTargetDeal)}
        deal={reviewTargetDeal}
        existingReview={reviewTargetDeal?.reviews?.find((r) => r.reviewerId === user.id) || null}
        targetName={
          reviewTargetDeal?.dealer?.businessName ||
          reviewTargetDeal?.dealer?.name ||
          "Dealer"
        }
        onClose={() => setReviewTargetDeal(null)}
        onSaved={() => {
          loadData();
          showToast("ok", "Review saved & Dealer Trust Score updated!");
        }}
      />
    </div>
  );
}
