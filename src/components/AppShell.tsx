"use client";

import React, { useState } from "react";
import { UserProfile } from "@/types/agriconnect";
import { Navbar } from "./Navbar";
import { AuthModal } from "./AuthModal";
import { ProfileModal } from "./ProfileModal";
import { TrustScoreModal } from "./TrustScoreModal";
import { MarketplaceLanding } from "./MarketplaceLanding";
import { FarmerDashboard } from "./FarmerDashboard";
import { DealerDashboard } from "./DealerDashboard";
import { AdminDashboard } from "./AdminDashboard";

interface AppShellProps {
  initialUser: UserProfile | null;
}

export function AppShell({ initialUser }: AppShellProps) {
  const [user, setUser] = useState<UserProfile | null>(initialUser);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialTab, setAuthInitialTab] = useState<"login" | "register">("login");
  const [profileOpen, setProfileOpen] = useState(false);
  const [trustTarget, setTrustTarget] = useState<{
    id: string;
    initial?: Partial<UserProfile>;
  } | null>(null);

  async function refreshUser() {
    try {
      const res = await fetch("/api/auth/me");
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
      }
    } catch {
      // ignore
    }
  }

  async function handleDemoLogin(preset: string) {
    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preset }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setUser(data.user);
      }
    } catch {
      // ignore
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  }

  function handleOpenTrust(u: Partial<UserProfile>) {
    if (!u.id) return;
    setTrustTarget({ id: u.id, initial: u });
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#faf7f2]">
      <Navbar
        user={user}
        onOpenAuth={(tab = "login") => {
          setAuthInitialTab(tab);
          setAuthModalOpen(true);
        }}
        onDemoLogin={handleDemoLogin}
        onLogout={handleLogout}
        onOpenProfile={() => setProfileOpen(true)}
        onOpenTrust={handleOpenTrust}
      />

      <main className="flex-1">
        {!user && (
          <MarketplaceLanding
            onDemoLogin={handleDemoLogin}
            onOpenAuth={(tab = "login") => {
              setAuthInitialTab(tab);
              setAuthModalOpen(true);
            }}
            onOpenTrust={handleOpenTrust}
          />
        )}

        {user?.role === "FARMER" && (
          <FarmerDashboard
            user={user}
            onRefreshUser={refreshUser}
            onOpenTrust={handleOpenTrust}
          />
        )}

        {user?.role === "DEALER" && (
          <DealerDashboard
            user={user}
            onRefreshUser={refreshUser}
            onOpenTrust={handleOpenTrust}
          />
        )}

        {user?.role === "ADMIN" && (
          <AdminDashboard user={user} onOpenTrust={handleOpenTrust} />
        )}
      </main>

      <footer className="border-t border-earth-200 bg-white py-5 text-center text-xs text-stone-500">
        AGRICONNECT • Direct Farmer-to-Dealer Marketplace • SQLite + Prisma ORM • Zero Middlemen
      </footer>

      <AuthModal
        open={authModalOpen}
        initialTab={authInitialTab}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(u) => setUser(u)}
      />

      {user && (
        <ProfileModal
          open={profileOpen}
          user={user}
          onClose={() => setProfileOpen(false)}
          onUpdated={(updated) => setUser(updated)}
          onDeleted={() => setUser(null)}
          onOpenTrust={handleOpenTrust}
        />
      )}

      <TrustScoreModal
        userId={trustTarget?.id || null}
        initialUser={trustTarget?.initial}
        onClose={() => setTrustTarget(null)}
      />
    </div>
  );
}
