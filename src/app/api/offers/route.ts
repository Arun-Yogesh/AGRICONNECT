import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { offerCreateSchema } from "@/lib/validation";
import { fail, handleApiError, ok } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return fail("Authentication required.", 401);
    }

    const { searchParams } = new URL(req.url);
    const lotId = searchParams.get("lotId");
    const status = searchParams.get("status");

    const where: Record<string, unknown> = {};
    if (lotId) where.lotId = lotId;
    if (status && status !== "ALL") where.status = status;

    if (session.role === "DEALER") {
      where.dealerId = session.id;
    } else if (session.role === "FARMER") {
      where.lot = { farmerId: session.id };
    }

    const offers = await prisma.offer.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        lot: {
          include: {
            farmer: {
              select: {
                id: true,
                name: true,
                district: true,
                state: true,
                verificationStatus: true,
                trustScore: true,
              },
            },
          },
        },
        dealer: {
          select: {
            id: true,
            name: true,
            businessName: true,
            district: true,
            state: true,
            verificationStatus: true,
            mandiLicense: true,
            gstNumber: true,
            trustScore: true,
            trustVerificationPts: true,
            trustDealsPts: true,
            trustRatingPts: true,
            avgPaymentRating: true,
            avgPickupRating: true,
            avgQualityRating: true,
            completedDealsCount: true,
            reviewsCount: true,
          },
        },
        deal: {
          select: { id: true, status: true },
        },
      },
    });

    return ok({ offers });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return fail("Authentication required.", 401);
    }
    if (session.role !== "DEALER" && session.role !== "ADMIN") {
      return fail("Only Dealers can submit offers on crop lots.", 403);
    }
    if (session.role === "DEALER" && session.verificationStatus !== "Verified") {
      return fail(
        "Only Verified Dealers can submit direct offers. Please complete KYC and await Admin approval.",
        403
      );
    }

    const body = await req.json();
    const data = offerCreateSchema.parse(body);

    const lot = await prisma.cropLot.findUnique({ where: { id: data.lotId } });
    if (!lot) {
      return fail("Crop lot not found.", 404);
    }
    if (lot.status !== "Available") {
      return fail(`Cannot place an offer on a lot with status "${lot.status}".`, 400);
    }
    if (data.quantity > lot.quantity) {
      return fail(
        `Offer quantity (${data.quantity}) exceeds available lot quantity (${lot.quantity} ${lot.unit}).`,
        400
      );
    }

    const offer = await prisma.offer.create({
      data: {
        lotId: lot.id,
        dealerId: session.id,
        offerPrice: data.offerPrice,
        quantity: data.quantity,
        pickupDate: new Date(data.pickupDate),
        notes: data.notes || null,
        status: "Pending",
      },
      include: {
        lot: true,
        dealer: {
          select: {
            id: true,
            name: true,
            businessName: true,
            district: true,
            verificationStatus: true,
            trustScore: true,
          },
        },
      },
    });

    return ok({ offer }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
