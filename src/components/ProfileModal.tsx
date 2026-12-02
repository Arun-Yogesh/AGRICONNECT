"use client";

import React, { useState } from "react";
import { ShieldCheck, Trash2, UserCog, X } from "lucide-react";
import { UserProfile } from "@/types/agriconnect";
import { TrustScorePill, VerificationBadge } from "./TrustBadge";
import { ConfirmModal } from "./ConfirmModal";

interface ProfileModalProps {
  open: boolean;
  user: UserProfile;
  onClose: () => void;
  onUpdated: (user: UserProfile) => void;
  onDeleted: () => void;
  onOpenTrust: (user: UserProfile) => void;
}

export function ProfileModal({
  open,
  user,
  onClose,
  onUpdated,
  onDeleted,
  onOpenTrust,
}: ProfileModalProps) {
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone || "");
  const [district, setDistrict] = useState(user.district);
  const [stateName, setStateName] = useState(user.state);
  const [villageOrCity, setVillageOrCity] = useState(user.villageOrCity || "");
  const [bio, setBio] = useState(user.bio || "");
  const [kisanId, setKisanId] = useState(user.kisanId || "");
  const [farmSizeAcres, setFarmSizeAcres] = useState(
    user.farmSizeAcres != null ? String(user.farmSizeAcres) : ""
  );
  const [primaryCrops, setPrimaryCrops] = useState(user.primaryCrops || "");
  const [businessName, setBusinessName] = useState(user.businessName || "");
  const [mandiLicense, setMandiLicense] = useState(user.mandiLicense || "");
  const [gstNumber, setGstNumber] = useState(user.gstNumber || "");
  const [kycDocRef, setKycDocRef] = useState(user.kycDocRef || "");
  const [kycNotes, setKycNotes] = useState(user.kycNotes || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);

  if (!open) return null;

  async function saveProfile(submitForVerification = false) {
    setError("");
    setMessage("");
    setSaving(true);
    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          district,
          state: stateName,
          villageOrCity,
          bio,
          kisanId: user.role === "FARMER" ? kisanId : undefined,
          farmSizeAcres:
            user.role === "FARMER" && farmSizeAcres ? Number(farmSizeAcres) : undefined,
          primaryCrops: user.role === "FARMER" ? primaryCrops : undefined,
          businessName: user.role === "DEALER" ? businessName : undefined,
          mandiLicense: user.role === "DEALER" ? mandiLicense : undefined,
          gstNumber: user.role === "DEALER" ? gstNumber : undefined,
          kycDocRef,
          kycNotes,
          submitForVerification,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update profile.");
        return;
      }
      onUpdated(data.user);
      setMessage(
        submitForVerification
          ? "Profile updated & KYC submitted for Admin verification!"
          : "Profile saved to SQLite database."
      );
    } catch {
      setError("Network error while saving profile.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate() {
    setSaving(true);
    try {
      const res = await fetch(`/api/users/${user.id}?mode=deactivate`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Could not deactivate account.");
        setConfirmDeactivate(false);
        return;
      }
      setConfirmDeactivate(false);
      onDeleted();
      onClose();
    } catch {
      setError("Network error.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
        <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-earth-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-earth-200 bg-emerald-800 px-6 py-4 text-white">
            <div className="flex items-center gap-2.5">
              <UserCog className="h-5 w-5 text-amber-300" />
              <div>
                <h2 className="text-lg font-bold">Profile & KYC Verification</h2>
                <p className="text-xs text-emerald-100">
                  Manage your verified credentials & farm/business profile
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

          <div className="space-y-5 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-earth-200 bg-earth-50 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <VerificationBadge status={user.verificationStatus} />
                <TrustScorePill
                  score={user.trustScore}
                  onClick={() => onOpenTrust(user)}
                  size="md"
                />
              </div>
              <span className="text-xs text-stone-500">
                Role: <strong className="text-stone-800">{user.role}</strong>
              </span>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
                {error}
              </div>
            )}
            {message && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
                {message}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">Name</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">Phone</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">District</label>
                <input
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">State</label>
                <input
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">
                Village / Market Yard
              </label>
              <input
                value={villageOrCity}
                onChange={(e) => setVillageOrCity(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </div>

            {user.role === "FARMER" && (
              <div className="grid gap-3 rounded-xl border border-earth-200 bg-earth-50 p-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Kisan / Farmer ID
                  </label>
                  <input
                    value={kisanId}
                    onChange={(e) => setKisanId(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Farm Size (Acres)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={farmSizeAcres}
                    onChange={(e) => setFarmSizeAcres(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Primary Crops
                  </label>
                  <input
                    value={primaryCrops}
                    onChange={(e) => setPrimaryCrops(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>
            )}

            {user.role === "DEALER" && (
              <div className="grid gap-3 rounded-xl border border-earth-200 bg-earth-50 p-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Business Name
                  </label>
                  <input
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Mandi License
                  </label>
                  <input
                    value={mandiLicense}
                    onChange={(e) => setMandiLicense(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    GST Number
                  </label>
                  <input
                    value={gstNumber}
                    onChange={(e) => setGstNumber(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  KYC Document Reference
                </label>
                <input
                  value={kycDocRef}
                  onChange={(e) => setKycDocRef(e.target.value)}
                  placeholder="PM-KISAN-DOC.pdf"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  KYC Notes
                </label>
                <input
                  value={kycNotes}
                  onChange={(e) => setKycNotes(e.target.value)}
                  placeholder="Optional note for reviewer"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">Bio</label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-earth-200">
              {user.role !== "ADMIN" ? (
                <button
                  type="button"
                  onClick={() => setConfirmDeactivate(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Deactivate Account
                </button>
              ) : (
                <div />
              )}

              <div className="flex flex-wrap gap-2">
                {user.role !== "ADMIN" && user.verificationStatus !== "Verified" && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => saveProfile(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-800 hover:bg-amber-100"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Submit / Resubmit KYC
                  </button>
                )}
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveProfile(false)}
                  className="rounded-xl bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmDeactivate}
        title="Deactivate Your Account?"
        message="Your profile and active listings will be hidden from the marketplace. You can ask an Admin to reactivate it later."
        confirmLabel="Deactivate Account"
        loading={saving}
        onConfirm={handleDeactivate}
        onCancel={() => setConfirmDeactivate(false)}
      />
    </>
  );
}
