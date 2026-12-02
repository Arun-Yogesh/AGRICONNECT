import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  sanitizeUser,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { loginSchema } from "@/lib/validation";
import { fail, handleApiError, ok } from "@/lib/api-response";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = loginSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (!user) {
      return fail("Invalid email or password.", 401);
    }
    if (!user.isActive) {
      return fail("This account has been deactivated. Contact Admin.", 403);
    }

    const valid = await verifyPassword(data.password, user.passwordHash);
    if (!valid) {
      return fail("Invalid email or password.", 401);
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
