import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  sanitizeUser,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth";
import { registerSchema } from "@/lib/validation";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { recalculateUserTrustScore } from "@/lib/trust";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = registerSchema.parse(body);

    const existing = await prisma.user.findUnique({
      where: { email: data.email },
    });
    if (existing) {
      return fail("An account with this email already exists.", 409);
    }

    const passwordHash = await hashPassword(data.password);
    const hasKycFields =
      data.role === "FARMER"
        ? Boolean(data.kisanId || data.kycDocRef)
        : Boolean(data.mandiLicense || data.gstNumber || data.kycDocRef);

    const verificationStatus =
      data.submitKycNow || hasKycFields ? "Pending" : "Unverified";

    const created = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash,
        role: data.role,
        phone: data.phone || null,
        district: data.district,
        state: data.state,
        villageOrCity: data.villageOrCity || null,
        bio: data.bio || null,
        verificationStatus,
        kisanId: data.role === "FARMER" ? data.kisanId || null : null,
        farmSizeAcres:
          data.role === "FARMER" && data.farmSizeAcres != null
            ? data.farmSizeAcres
            : null,
        primaryCrops: data.role === "FARMER" ? data.primaryCrops || null : null,
        mandiLicense: data.role === "DEALER" ? data.mandiLicense || null : null,
        gstNumber: data.role === "DEALER" ? data.gstNumber || null : null,
        businessName: data.role === "DEALER" ? data.businessName || null : null,
        kycDocRef: data.kycDocRef || null,
      },
    });

    const updated = await recalculateUserTrustScore(created.id);
    const userObj = sanitizeUser(updated || created);

    const token = await signSessionToken({
      userId: userObj.id,
      role: userObj.role,
      email: userObj.email,
    });

    const res = ok({ user: userObj }, 201);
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
