import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

export const SESSION_COOKIE_NAME = "agriconnect_session";

function getSecretKey() {
  const secret =
    process.env.AUTH_SECRET || "agriconnect-local-dev-secret-key-change-in-prod-2026";
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export interface SessionPayload {
  userId: string;
  role: string;
  email: string;
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.userId === "string" &&
      typeof payload.role === "string" &&
      typeof payload.email === "string"
    ) {
      return {
        userId: payload.userId,
        role: payload.role,
        email: payload.email,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function getSessionUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      phone: true,
      district: true,
      state: true,
      villageOrCity: true,
      bio: true,
      isActive: true,
      verificationStatus: true,
      kisanId: true,
      farmSizeAcres: true,
      primaryCrops: true,
      mandiLicense: true,
      gstNumber: true,
      businessName: true,
      kycDocRef: true,
      kycNotes: true,
      verifiedAt: true,
      trustScore: true,
      trustVerificationPts: true,
      trustDealsPts: true,
      trustRatingPts: true,
      avgPaymentRating: true,
      avgPickupRating: true,
      avgQualityRating: true,
      completedDealsCount: true,
      reviewsCount: true,
      createdAt: true,
    },
  });

  if (!user || !user.isActive) return null;
  return user;
}

export function sanitizeUser<T extends { passwordHash?: string }>(user: T): Omit<T, "passwordHash"> {
  const copy = { ...user };
  delete copy.passwordHash;
  return copy;
}
