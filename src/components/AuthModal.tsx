"use client";

import React, { useState } from "react";
import { Leaf, ShieldCheck, Store, UserCheck, X, KeyRound } from "lucide-react";
import { UserProfile } from "@/types/agriconnect";

interface AuthModalProps {
  open: boolean;
  initialTab?: "login" | "register";
  onClose: () => void;
  onSuccess: (user: UserProfile) => void;
}

export function AuthModal({
  open,
  initialTab = "login",
  onClose,
  onSuccess,
}: AuthModalProps) {
  const [tab, setTab] = useState<"login" | "register">(initialTab);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Login form
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Register form
  const [role, setRole] = useState<"FARMER" | "DEALER">("FARMER");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [district, setDistrict] = useState("");
  const [stateName, setStateName] = useState("");
  const [villageOrCity, setVillageOrCity] = useState("");
  const [bio, setBio] = useState("");
  const [kisanId, setKisanId] = useState("");
  const [farmSizeAcres, setFarmSizeAcres] = useState("");
  const [primaryCrops, setPrimaryCrops] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [mandiLicense, setMandiLicense] = useState("");
  const [gstNumber, setGstNumber] = useState("");
  const [kycDocRef, setKycDocRef] = useState("");
  const [submitKycNow, setSubmitKycNow] = useState(true);

  if (!open) return null;

  async function handleDemo(preset: string) {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preset }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Demo login failed");
        return;
      }
      onSuccess(data.user);
      onClose();
    } catch {
      setError("Network error while logging in.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed");
        return;
      }
      onSuccess(data.user);
      onClose();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          role,
          phone,
          district,
          state: stateName,
          villageOrCity,
          bio,
          kisanId: role === "FARMER" ? kisanId : undefined,
          farmSizeAcres:
            role === "FARMER" && farmSizeAcres ? Number(farmSizeAcres) : undefined,
          primaryCrops: role === "FARMER" ? primaryCrops : undefined,
          businessName: role === "DEALER" ? businessName : undefined,
          mandiLicense: role === "DEALER" ? mandiLicense : undefined,
          gstNumber: role === "DEALER" ? gstNumber : undefined,
          kycDocRef,
          submitKycNow,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed");
        return;
      }
      onSuccess(data.user);
      onClose();
    } catch {
      setError("Network error while registering.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-earth-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-earth-200 bg-emerald-800 px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Leaf className="h-6 w-6 text-amber-300" />
            <div>
              <h2 className="text-lg font-bold">AGRICONNECT Access</h2>
              <p className="text-xs text-emerald-100">
                Sign in, create a verified Farmer/Dealer account, or use 1-Click Demo Login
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

        <div className="p-6">
          {/* 1-Click Demo Login Bar */}
          <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
            <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800">
              <KeyRound className="h-3.5 w-3.5" />
              1-Click Demo Login (SQLite Persisted)
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemo("VERIFIED_FARMER")}
                className="flex flex-col items-start rounded-lg border border-emerald-300 bg-white px-3 py-2 text-left text-xs font-semibold text-emerald-900 hover:bg-emerald-100 transition"
              >
                <span className="flex items-center gap-1 text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5" /> Verified Farmer
                </span>
                <span className="mt-0.5 text-[11px] font-normal text-stone-500">
                  Rajeshwar (Nashik)
                </span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemo("PENDING_FARMER")}
                className="flex flex-col items-start rounded-lg border border-amber-300 bg-white px-3 py-2 text-left text-xs font-semibold text-amber-900 hover:bg-amber-50 transition"
              >
                <span className="flex items-center gap-1 text-amber-700">
                  <Leaf className="h-3.5 w-3.5" /> Pending Farmer
                </span>
                <span className="mt-0.5 text-[11px] font-normal text-stone-500">
                  Sukhvinder (Punjab)
                </span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemo("VERIFIED_DEALER")}
                className="flex flex-col items-start rounded-lg border border-emerald-300 bg-white px-3 py-2 text-left text-xs font-semibold text-emerald-900 hover:bg-emerald-100 transition"
              >
                <span className="flex items-center gap-1 text-emerald-700">
                  <Store className="h-3.5 w-3.5" /> Verified Dealer
                </span>
                <span className="mt-0.5 text-[11px] font-normal text-stone-500">
                  Vikram Agro (Pune)
                </span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemo("ADMIN")}
                className="flex flex-col items-start rounded-lg border border-stone-300 bg-white px-3 py-2 text-left text-xs font-semibold text-stone-900 hover:bg-stone-100 transition"
              >
                <span className="flex items-center gap-1 text-stone-700">
                  <UserCheck className="h-3.5 w-3.5" /> Admin Officer
                </span>
                <span className="mt-0.5 text-[11px] font-normal text-stone-500">
                  Ananya (KYC Admin)
                </span>
              </button>
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="mb-5 flex rounded-xl bg-earth-100 p-1">
            <button
              type="button"
              onClick={() => {
                setTab("login");
                setError("");
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                tab === "login"
                  ? "bg-white text-emerald-800 shadow-sm"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("register");
                setError("");
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                tab === "register"
                  ? "bg-white text-emerald-800 shadow-sm"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              Register Account + KYC
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">
              {error}
            </div>
          )}

          {tab === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-600">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="farmer.verified@agriconnect.in"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-600">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="demo1234"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
                <p className="mt-1 text-xs text-stone-500">
                  Demo password for seeded accounts: <code className="font-semibold">demo1234</code>
                </p>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-emerald-700 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Sign In"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              {/* Role Selection */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole("FARMER")}
                  className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition ${
                    role === "FARMER"
                      ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                      : "border-stone-200 text-stone-600 hover:bg-stone-50"
                  }`}
                >
                  <Leaf className="h-4 w-4" /> I am a Farmer
                </button>
                <button
                  type="button"
                  onClick={() => setRole("DEALER")}
                  className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition ${
                    role === "DEALER"
                      ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                      : "border-stone-200 text-stone-600 hover:bg-stone-50"
                  }`}
                >
                  <Store className="h-4 w-4" /> I am a Dealer
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Full Name *
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ramesh Kulkarni"
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ramesh@farm.in"
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Password (min 6 chars) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Phone Number
                  </label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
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
                    placeholder="e.g. Nashik"
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    State *
                  </label>
                  <input
                    required
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="e.g. Maharashtra"
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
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
                  placeholder="e.g. Niphad / Gultekdi Yard"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              {/* Role-Specific KYC Details */}
              <div className="rounded-xl border border-earth-200 bg-earth-50 p-4 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-earth-800">
                  {role === "FARMER" ? "Farmer KYC & Land Details" : "Dealer Mandi & GST KYC"}
                </p>

                {role === "FARMER" ? (
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-stone-600">
                        Kisan / Farmer ID
                      </label>
                      <input
                        value={kisanId}
                        onChange={(e) => setKisanId(e.target.value)}
                        placeholder="MH-KIS-10293"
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
                        min="0"
                        value={farmSizeAcres}
                        onChange={(e) => setFarmSizeAcres(e.target.value)}
                        placeholder="8.5"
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
                        placeholder="Onion, Wheat"
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-stone-600">
                        Business Name
                      </label>
                      <input
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        placeholder="Agro Traders LLP"
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-stone-600">
                        Mandi License No.
                      </label>
                      <input
                        value={mandiLicense}
                        onChange={(e) => setMandiLicense(e.target.value)}
                        placeholder="APMC-MH-9081"
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-stone-600">
                        GSTIN
                      </label>
                      <input
                        value={gstNumber}
                        onChange={(e) => setGstNumber(e.target.value)}
                        placeholder="27AABCA1234M1Z5"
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
                      placeholder="e.g. KISAN-CARD-2026.pdf"
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={submitKycNow}
                        onChange={(e) => setSubmitKycNow(e.target.checked)}
                        className="h-4 w-4 rounded border-stone-300 text-emerald-700"
                      />
                      Submit KYC for Admin Verification now
                    </label>
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  Short Bio
                </label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell buyers or farmers about your farm or procurement standards..."
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-emerald-700 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60"
              >
                {loading ? "Creating account..." : "Create Account"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
