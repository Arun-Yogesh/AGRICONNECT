import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, SESSION_COOKIE_NAME } from "@/lib/auth";
import { updateProfileSchema } from "@/lib/validation";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { recalculateUserTrustScore } from "@/lib/trust";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const session = await getSessionUser();
    const isSelfOrAdmin = session && (session.id === id || session.role === "ADMIN");

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: Boolean(isSelfOrAdmin),
        role: true,
        phone: Boolean(isSelfOrAdmin),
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
        cropLots: {
          where: { status: "Available" },
          orderBy: { createdAt: "desc" },
          take: 10,
        },
        receivedReviews: {
          orderBy: { createdAt: "desc" },
          take: 15,
          include: {
            reviewer: {
              select: {
                id: true,
                name: true,
                role: true,
                verificationStatus: true,
                district: true,
              },
            },
            deal: {
              select: {
                id: true,
                lot: { select: { cropName: true } },
              },
            },
          },
        },
      },
    });

    if (!user) {
      return fail("User profile not found.", 404);
    }

    return ok({ user });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const session = await getSessionUser();
    if (!session) {
      return fail("Authentication required.", 401);
    }

    const isAdmin = session.role === "ADMIN";
    const isSelf = session.id === id;

    if (!isAdmin && !isSelf) {
      return fail("You are not authorized to update this profile.", 403);
    }

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      return fail("User not found.", 404);
    }

    const body = await req.json();
    const data = updateProfileSchema.parse(body);

    const updateData: Record<string, unknown> = {};

    if (data.name !== undefined) updateData.name = data.name;
    if (data.phone !== undefined) updateData.phone = data.phone || null;
    if (data.district !== undefined) updateData.district = data.district;
    if (data.state !== undefined) updateData.state = data.state;
    if (data.villageOrCity !== undefined) updateData.villageOrCity = data.villageOrCity || null;
    if (data.bio !== undefined) updateData.bio = data.bio || null;

    if (existing.role === "FARMER") {
      if (data.kisanId !== undefined) updateData.kisanId = data.kisanId || null;
      if (data.farmSizeAcres !== undefined) updateData.farmSizeAcres = data.farmSizeAcres;
      if (data.primaryCrops !== undefined) updateData.primaryCrops = data.primaryCrops || null;
    }

    if (existing.role === "DEALER") {
      if (data.mandiLicense !== undefined) updateData.mandiLicense = data.mandiLicense || null;
      if (data.gstNumber !== undefined) updateData.gstNumber = data.gstNumber || null;
      if (data.businessName !== undefined) updateData.businessName = data.businessName || null;
    }

    if (data.kycDocRef !== undefined) updateData.kycDocRef = data.kycDocRef || null;
    if (data.kycNotes !== undefined) updateData.kycNotes = data.kycNotes || null;

    // Self submitting / resubmitting KYC moves status to Pending
    if (data.submitForVerification) {
      updateData.verificationStatus = "Pending";
      updateData.verifiedAt = null;
    }

    // Only Admin can approve/reject verification status directly or toggle isActive
    if (data.verificationStatus !== undefined) {
      if (!isAdmin) {
        return fail("Only Admin can change verification status directly.", 403);
      }
      updateData.verificationStatus = data.verificationStatus;
      updateData.verifiedAt = data.verificationStatus === "Verified" ? new Date() : null;
    }

    if (data.isActive !== undefined) {
      if (!isAdmin && !isSelf) {
        return fail("Forbidden.", 403);
      }
      updateData.isActive = data.isActive;
    }

    await prisma.user.update({
      where: { id },
      data: updateData,
    });

    const recalculated = await recalculateUserTrustScore(id);
    if (!recalculated) {
      return fail("User not found after update.", 404);
    }

    const { passwordHash: _ph, ...safeUser } = recalculated;
    void _ph;
    return ok({ user: safeUser });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const session = await getSessionUser();
    if (!session) {
      return fail("Authentication required.", 401);
    }

    const isAdmin = session.role === "ADMIN";
    const isSelf = session.id === id;

    if (!isAdmin && !isSelf) {
      return fail("You are not authorized to delete this account.", 403);
    }

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      return fail("User not found.", 404);
    }

    const { searchParams } = new URL(req.url);
    const mode = searchParams.get("mode") || (isAdmin ? "hard" : "deactivate");

    if (mode === "hard") {
      if (!isAdmin && !isSelf) {
        return fail("Forbidden.", 403);
      }
      if (existing.id === session.id && existing.role === "ADMIN") {
        return fail("Admin cannot delete their own active admin account.", 400);
      }
      await prisma.user.delete({ where: { id } });
    } else {
      await prisma.user.update({
        where: { id },
        data: { isActive: false },
      });
    }

    const res = ok({ deleted: true, mode });
    if (isSelf) {
      res.cookies.set(SESSION_COOKIE_NAME, "", {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
    }
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
