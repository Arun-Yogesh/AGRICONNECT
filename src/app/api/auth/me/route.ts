import { SESSION_COOKIE_NAME, getSessionUser } from "@/lib/auth";
import { ok } from "@/lib/api-response";
import { seedDatabaseIfEmpty } from "@/lib/seed-data";

export async function GET() {
  await seedDatabaseIfEmpty();
  const user = await getSessionUser();
  return ok({ user });
}

export async function POST() {
  const res = ok({ success: true });
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
