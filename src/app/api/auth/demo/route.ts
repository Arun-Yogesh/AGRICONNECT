import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { sanitizeUser, SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth";
import { seedDatabaseIfEmpty } from "@/lib/seed-data";
import { fail, handleApiError, ok } from "@/lib/api-response";

const DEMO_EMAIL_BY_KEY: Record<string, string> = {
  VERIFIED_FARMER: "farmer.verified@agriconnect.in",
  PENDING_FARMER: "farmer.pending@agriconnect.in",
  VERIFIED_DEALER: "dealer.verified@agriconnect.in",
  ADMIN: "admin@agriconnect.in",
};

export async function POST(req: NextRequest) {
  try {
    await seedDatabaseIfEmpty();

    const body = await req.json();
    const demoKey = typeof body?.preset === "string" ? body.preset : "";
    const email =
      DEMO_EMAIL_BY_KEY[demoKey] ||
      (typeof body?.email === "string" ? body.email.toLowerCase() : "");

    if (!email) {
      return fail("Invalid demo login preset.", 400);
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return fail("Demo account not found in database.", 404);
    }
    if (!user.isActive) {
      await prisma.user.update({
        where: { id: user.id },
        data: { isActive: true },
      });
    }

    const token = await signSessionToken({
      userId: user.id,
      role: user.role,
      email: user.email,
    });

    const res = ok({ user: sanitizeUser(user) });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
