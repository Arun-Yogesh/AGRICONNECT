"use client";

import React from "react";
import { LogIn, LogOut, Sprout, UserCog } from "lucide-react";
import { UserProfile } from "@/types/agriconnect";
import { TrustScorePill, VerificationBadge } from "./TrustBadge";

interface NavbarProps {
  user: UserProfile | null;
  onOpenAuth: (tab?: "login" | "register") => void;
  onDemoLogin: (preset: string) => void;
  onLogout: () => void;
  onOpenProfile: () => void;
  onOpenTrust: (user: UserProfile) => void;
}

export function Navbar({
  user,
  onOpenAuth,
  onDemoLogin,
  onLogout,
  onOpenProfile,
  onOpenTrust,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-earth-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-700 to-emerald-900 text-white shadow-sm">
            <Sprout className="h-6 w-6 text-amber-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-extrabold tracking-tight text-emerald-900">
                AGRICONNECT
              </span>
              <span className="hidden rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800 sm:inline-block">
                Direct Farm-to-Dealer
              </span>
            </div>
            <p className="text-xs text-stone-500">
              Zero Middlemen • Verified KYC • Dynamic Trust Engine
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!user ? (
            <>
              <div className="hidden items-center gap-1.5 rounded-xl border border-earth-200 bg-earth-50 px-2 py-1 lg:flex">
                <span className="px-1.5 text-[11px] font-bold uppercase tracking-wider text-earth-700">
                  1-Click Demo:
                </span>
                <button
                  type="button"
                  onClick={() => onDemoLogin("VERIFIED_FARMER")}
                  className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-emerald-800 border border-emerald-200 hover:bg-emerald-50"
                >
                  Verified Farmer
                </button>
                <button
                  type="button"
                  onClick={() => onDemoLogin("PENDING_FARMER")}
                  className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-amber-800 border border-amber-200 hover:bg-amber-50"
                >
                  Pending Farmer
                </button>
                <button
                  type="button"
                  onClick={() => onDemoLogin("VERIFIED_DEALER")}
                  className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-emerald-800 border border-emerald-200 hover:bg-emerald-50"
                >
                  Verified Dealer
                </button>
                <button
                  type="button"
                  onClick={() => onDemoLogin("ADMIN")}
                  className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-stone-800 border border-stone-200 hover:bg-stone-100"
                >
                  Admin
                </button>
              </div>
              <button
                type="button"
                onClick={() => onOpenAuth("login")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800"
              >
                <LogIn className="h-4 w-4" />
                Sign In / Register
              </button>
            </>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-bold text-stone-900">{user.name}</p>
                <p className="text-[11px] font-medium text-stone-500">
                  {user.role} • {user.district}, {user.state}
                </p>
              </div>
              <VerificationBadge status={user.verificationStatus} />
              <TrustScorePill
                score={user.trustScore}
                onClick={() => onOpenTrust(user)}
              />
              <button
                type="button"
                onClick={onOpenProfile}
                className="inline-flex items-center gap-1.5 rounded-xl border border-earth-300 bg-earth-50 px-3 py-1.5 text-xs font-semibold text-earth-900 hover:bg-earth-100"
              >
                <UserCog className="h-3.5 w-3.5" />
                Profile & KYC
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
