import { SESSION_COOKIE_NAME } from "@/lib/auth";
import { ok } from "@/lib/api-response";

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
