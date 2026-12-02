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
  CheckCircle2,
  ClipboardCheck,
  Package,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import { CropLotItem, DealItem, UserProfile } from "@/types/agriconnect";
import { formatDate, formatINR, getStatusBadgeStyle } from "@/lib/format";
import { TrustScorePill, VerificationBadge } from "./TrustBadge";
import { ConfirmModal } from "./ConfirmModal";

interface AdminDashboardProps {
  user: UserProfile;
  onOpenTrust: (u: Partial<UserProfile>) => void;
}

export function AdminDashboard({ user, onOpenTrust }: AdminDashboardProps) {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [lots, setLots] = useState<CropLotItem[]>([]);
  const [deals, setDeals] = useState<DealItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"kyc" | "users" | "listings" | "deals">(
    "kyc"
  );
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [deleteUserTarget, setDeleteUserTarget] = useState<UserProfile | null>(null);
  const [deleteLotTarget, setDeleteLotTarget] = useState<CropLotItem | null>(null);
  const [deleteDealTarget, setDeleteDealTarget] = useState<DealItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const showToast = (type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [uRes, lRes, dRes] = await Promise.all([
        fetch("/api/users?includeInactive=true"),
        fetch("/api/lots?includeAll=true"),
        fetch("/api/deals"),
      ]);
      const [uJson, lJson, dJson] = await Promise.all([
        uRes.json(),
        lRes.json(),
        dRes.json(),
      ]);
      if (uRes.ok) setUsers(uJson.users || []);
      if (lRes.ok) setLots(lJson.lots || []);
      if (dRes.ok) setDeals(dJson.deals || []);
    } catch {
      showToast("err", "Failed to load admin records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleVerification(
    targetUser: UserProfile,
    verificationStatus: "Verified" | "Rejected" | "Pending"
  ) {
    try {
      const res = await fetch(`/api/users/${targetUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ verificationStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("err", data.error || "Failed to update KYC status.");
        return;
      }
      showToast(
        "ok",
        `${targetUser.name} marked as ${verificationStatus}. Trust Score updated to ${data.user.trustScore}/100.`
      );
      await loadAll();
    } catch {
      showToast("err", "Network error updating verification.");
    }
  }

  async function handleToggleActive(targetUser: UserProfile) {
    try {
      const res = await fetch(`/api/users/${targetUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !targetUser.isActive }),
      });
      if (!res.ok) {
        const data = await res.json();
        showToast("err", data.error || "Failed to toggle user state.");
        return;
      }
      showToast(
        "ok",
        `${targetUser.name} ${targetUser.isActive ? "deactivated" : "reactivated"}.`
      );
      await loadAll();
    } catch {
      showToast("err", "Network error.");
    }
  }

  async function confirmDeleteUser() {
    if (!deleteUserTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/users/${deleteUserTarget.id}?mode=hard`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("err", data.error || "Cannot remove user.");
        return;
      }
      setDeleteUserTarget(null);
      showToast("ok", "User permanently removed from SQLite.");
      await loadAll();
    } catch {
      showToast("err", "Network error removing user.");
    } finally {
      setDeleting(false);
    }
  }

  async function confirmDeleteLot() {
    if (!deleteLotTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/lots/${deleteLotTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        showToast("err", data.error || "Cannot delete lot.");
        return;
      }
      setDeleteLotTarget(null);
      showToast("ok", "Crop lot removed.");
      await loadAll();
    } catch {
      showToast("err", "Network error.");
    } finally {
      setDeleting(false);
    }
  }

  async function confirmDeleteDeal() {
    if (!deleteDealTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/deals/${deleteDealTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        showToast("err", data.error || "Cannot delete deal.");
        return;
      }
      setDeleteDealTarget(null);
      showToast("ok", "Deal record removed.");
      await loadAll();
    } catch {
      showToast("err", "Network error.");
    } finally {
      setDeleting(false);
    }
  }

  const kpis = useMemo(() => {
    const pendingKyc = users.filter((u) => u.verificationStatus === "Pending").length;
    const verifiedUsers = users.filter((u) => u.verificationStatus === "Verified").length;
    const totalProfitSaved = deals
      .filter((d) => d.status !== "Cancelled")
      .reduce((acc, d) => acc + d.profitSaved, 0);
    return {
      totalUsers: users.length,
      pendingKyc,
      verifiedUsers,
      totalLots: lots.length,
      totalProfitSaved,
    };
  }, [users, lots, deals]);

  const chartData = useMemo(() => {
    const counts = { Verified: 0, Pending: 0, Unverified: 0, Rejected: 0 };
    users.forEach((u) => {
      if (u.verificationStatus in counts) {
        counts[u.verificationStatus as keyof typeof counts] += 1;
      }
    });
    return Object.entries(counts).map(([status, count]) => ({ status, count }));
  }, [users]);

  const kycQueue = useMemo(() => {
    return users
      .filter((u) => u.role !== "ADMIN")
      .filter((u) => statusFilter === "ALL" || u.verificationStatus === statusFilter);
  }, [users, statusFilter]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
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

      <div>
        <h1 className="text-2xl font-extrabold text-stone-900">
          Admin Verification & Governance Console
        </h1>
        <p className="text-sm text-stone-600">
          Logged in as {user.name} — Review KYC requests, verify Kisan/Mandi IDs, and moderate
          marketplace records.
        </p>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-amber-800">
            <span>Pending KYC Queue</span>
            <ClipboardCheck className="h-4 w-4 text-amber-700" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-amber-900">{kpis.pendingKyc}</p>
          <p className="mt-1 text-xs text-amber-800">Awaiting verification decision</p>
        </div>

        <div className="rounded-2xl border border-earth-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-stone-500">
            <span>Verified Members</span>
            <ShieldCheck className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-emerald-700">
            {kpis.verifiedUsers}{" "}
            <span className="text-base font-semibold text-stone-400">/ {kpis.totalUsers}</span>
          </p>
          <p className="mt-1 text-xs text-stone-500">Farmers, Dealers & Admins</p>
        </div>

        <div className="rounded-2xl border border-earth-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-stone-500">
            <span>Marketplace Lots</span>
            <Package className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-stone-900">{kpis.totalLots}</p>
          <p className="mt-1 text-xs text-stone-500">{deals.length} total deals tracked</p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-800 to-emerald-700 p-5 text-white shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-emerald-100">
            <span>Platform Profit Saved</span>
            <CheckCircle2 className="h-4 w-4 text-amber-300" />
          </div>
          <p className="mt-2 text-3xl font-extrabold">{formatINR(kpis.totalProfitSaved)}</p>
          <p className="mt-1 text-xs text-emerald-100">Saved for farmers vs. middlemen</p>
        </div>
      </div>

      {/* Verification Funnel Chart */}
      <div className="rounded-2xl border border-earth-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-base font-bold text-stone-900">
          Member KYC Verification Distribution
        </h2>
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5d5bc" />
              <XAxis dataKey="status" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" name="Accounts" fill="#047857" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-earth-200 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab("kyc")}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === "kyc"
              ? "bg-emerald-700 text-white"
              : "bg-white text-stone-700 border border-earth-200"
          }`}
        >
          KYC Requests ({kpis.pendingKyc} pending)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("users")}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === "users"
              ? "bg-emerald-700 text-white"
              : "bg-white text-stone-700 border border-earth-200"
          }`}
        >
          All Users ({users.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("listings")}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === "listings"
              ? "bg-emerald-700 text-white"
              : "bg-white text-stone-700 border border-earth-200"
          }`}
        >
          Manage Listings ({lots.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("deals")}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === "deals"
              ? "bg-emerald-700 text-white"
              : "bg-white text-stone-700 border border-earth-200"
          }`}
        >
          Manage Deals ({deals.length})
        </button>
      </div>

      {/* TAB 1: KYC REQUESTS */}
      {activeTab === "kyc" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {["ALL", "Pending", "Verified", "Unverified", "Rejected"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold border ${
                  statusFilter === st
                    ? "bg-emerald-700 text-white border-emerald-700"
                    : "bg-white text-stone-700 border-stone-200 hover:bg-stone-50"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="rounded-2xl bg-white p-8 text-center text-sm text-stone-500">
              Loading KYC profiles...
            </div>
          ) : (
            <div className="space-y-3">
              {kycQueue.map((u) => (
                <div
                  key={u.id}
                  className="rounded-2xl border border-earth-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-stone-900">{u.name}</h3>
                        <span className="rounded bg-earth-100 px-2 py-0.5 text-xs font-bold text-earth-800">
                          {u.role}
                        </span>
                        <VerificationBadge status={u.verificationStatus} />
                        <TrustScorePill
                          score={u.trustScore}
                          onClick={() => onOpenTrust(u)}
                        />
                      </div>
                      <p className="mt-1 text-xs text-stone-500">
                        {u.email} • {u.district}, {u.state}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2 text-xs text-stone-700">
                        {u.role === "FARMER" && (
                          <>
                            <span className="rounded-lg bg-earth-50 px-2.5 py-1 border border-earth-200">
                              Kisan ID: <strong>{u.kisanId || "Not provided"}</strong>
                            </span>
                            <span className="rounded-lg bg-earth-50 px-2.5 py-1 border border-earth-200">
                              Farm Size: <strong>{u.farmSizeAcres ?? "—"} acres</strong>
                            </span>
                          </>
                        )}
                        {u.role === "DEALER" && (
                          <>
                            <span className="rounded-lg bg-earth-50 px-2.5 py-1 border border-earth-200">
                              Mandi License: <strong>{u.mandiLicense || "Not provided"}</strong>
                            </span>
                            <span className="rounded-lg bg-earth-50 px-2.5 py-1 border border-earth-200">
                              GSTIN: <strong>{u.gstNumber || "Not provided"}</strong>
                            </span>
                          </>
                        )}
                        {u.kycDocRef && (
                          <span className="rounded-lg bg-earth-50 px-2.5 py-1 border border-earth-200">
                            Doc Ref: <strong>{u.kycDocRef}</strong>
                          </span>
                        )}
                      </div>
                      {u.kycNotes && (
                        <p className="mt-2 text-xs text-stone-600">Notes: {u.kycNotes}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {u.verificationStatus !== "Verified" && (
                        <button
                          type="button"
                          onClick={() => handleVerification(u, "Verified")}
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                        >
                          <ShieldCheck className="h-4 w-4" /> Approve (+20 Trust)
                        </button>
                      )}
                      {u.verificationStatus !== "Rejected" && (
                        <button
                          type="button"
                          onClick={() => handleVerification(u, "Rejected")}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <XCircle className="h-4 w-4" /> Reject
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ALL USERS */}
      {activeTab === "users" && (
        <div className="rounded-2xl border border-earth-200 bg-white shadow-sm overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-earth-200 bg-earth-50 text-xs font-bold uppercase tracking-wider text-stone-600">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">KYC Status</th>
                <th className="px-4 py-3">Trust Score</th>
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-earth-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-stone-900">{u.name}</p>
                    <p className="text-xs text-stone-500">
                      {u.email} • {u.district}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-semibold text-stone-700">{u.role}</td>
                  <td className="px-4 py-3">
                    <VerificationBadge status={u.verificationStatus} />
                  </td>
                  <td className="px-4 py-3">
                    <TrustScorePill score={u.trustScore} onClick={() => onOpenTrust(u)} />
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        u.isActive
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-stone-200 text-stone-700"
                      }`}
                    >
                      {u.isActive ? "Active" : "Deactivated"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u.id !== user.id && (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(u)}
                          className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                        >
                          {u.isActive ? "Deactivate" : "Reactivate"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteUserTarget(u)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: LISTINGS */}
      {activeTab === "listings" && (
        <div className="rounded-2xl border border-earth-200 bg-white shadow-sm overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-earth-200 bg-earth-50 text-xs font-bold uppercase tracking-wider text-stone-600">
              <tr>
                <th className="px-4 py-3">Crop Lot</th>
                <th className="px-4 py-3">Farmer</th>
                <th className="px-4 py-3">Asking / Mandi</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-earth-100">
              {lots.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-stone-900">{l.cropName}</p>
                    <p className="text-xs text-stone-500">
                      {l.quantity} {l.unit} • Grade {l.grade} • {l.district}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-stone-800">{l.farmer?.name}</p>
                    <VerificationBadge status={l.farmer?.verificationStatus} />
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-bold text-emerald-700">{formatINR(l.askingPrice)}</p>
                    <p className="text-xs text-stone-500">
                      Mandi: {formatINR(l.mandiBenchmarkPrice)}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeStyle(
                        l.status
                      )}`}
                    >
                      {l.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setDeleteLotTarget(l)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete Lot
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: DEALS */}
      {activeTab === "deals" && (
        <div className="rounded-2xl border border-earth-200 bg-white shadow-sm overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-earth-200 bg-earth-50 text-xs font-bold uppercase tracking-wider text-stone-600">
              <tr>
                <th className="px-4 py-3">Crop & Parties</th>
                <th className="px-4 py-3">Total & Profit Saved</th>
                <th className="px-4 py-3">Pickup</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-earth-100">
              {deals.map((d) => (
                <tr key={d.id}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-stone-900">
                      {d.lot?.cropName} ({d.quantity} {d.unit})
                    </p>
                    <p className="text-xs text-stone-500">
                      {d.farmer?.name} → {d.dealer?.businessName || d.dealer?.name}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-bold text-stone-900">{formatINR(d.totalAmount)}</p>
                    <p className="text-xs font-semibold text-emerald-700">
                      Saved +{formatINR(d.profitSaved)}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-stone-600">
                    {formatDate(d.pickupDate)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeStyle(
                        d.status
                      )}`}
                    >
                      {d.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setDeleteDealTarget(d)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteUserTarget)}
        title="Permanently Remove User?"
        message={`Delete "${deleteUserTarget?.name}" (${deleteUserTarget?.role}) and all associated records from SQLite?`}
        confirmLabel="Remove User"
        loading={deleting}
        onConfirm={confirmDeleteUser}
        onCancel={() => setDeleteUserTarget(null)}
      />

      <ConfirmModal
        open={Boolean(deleteLotTarget)}
        title="Delete Crop Lot?"
        message={`Remove "${deleteLotTarget?.cropName}" from the marketplace permanently?`}
        confirmLabel="Delete Lot"
        loading={deleting}
        onConfirm={confirmDeleteLot}
        onCancel={() => setDeleteLotTarget(null)}
      />

      <ConfirmModal
        open={Boolean(deleteDealTarget)}
        title="Remove Deal Record?"
        message={`Delete deal for "${deleteDealTarget?.lot?.cropName}"?`}
        confirmLabel="Remove Deal"
        loading={deleting}
        onConfirm={confirmDeleteDeal}
        onCancel={() => setDeleteDealTarget(null)}
      />
    </div>
  );
}
