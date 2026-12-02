import React from "react";
import { getSessionUser } from "@/lib/auth";
import { seedDatabaseIfEmpty } from "@/lib/seed-data";
import { AppShell } from "@/components/AppShell";
import { UserProfile } from "@/types/agriconnect";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await seedDatabaseIfEmpty();
  const sessionUser = await getSessionUser();

  const serializedUser: UserProfile | null = sessionUser
    ? {
        ...sessionUser,
        verifiedAt: sessionUser.verifiedAt ? sessionUser.verifiedAt.toISOString() : null,
        createdAt: sessionUser.createdAt ? sessionUser.createdAt.toISOString() : undefined,
      }
    : null;

  return <AppShell initialUser={serializedUser} />;
}
