import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { reviewCreateSchema } from "@/lib/validation";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { recalculateUserTrustScore } from "@/lib/trust";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const revieweeId = searchParams.get("revieweeId");
    const reviewerId = searchParams.get("reviewerId");
    const dealId = searchParams.get("dealId");

    const where: Record<string, unknown> = {};
    if (revieweeId) where.revieweeId = revieweeId;
    if (reviewerId) where.reviewerId = reviewerId;
    if (dealId) where.dealId = dealId;

    const reviews = await prisma.review.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        reviewer: {
          select: { id: true, name: true, role: true, verificationStatus: true, district: true },
        },
        reviewee: {
          select: { id: true, name: true, role: true, verificationStatus: true, district: true },
        },
        deal: {
          select: {
            id: true,
            agreedPrice: true,
            quantity: true,
            unit: true,
            lot: { select: { cropName: true } },
          },
        },
      },
    });

    return ok({ reviews });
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

    const body = await req.json();
    const data = reviewCreateSchema.parse(body);

    const deal = await prisma.deal.findUnique({ where: { id: data.dealId } });
    if (!deal) {
      return fail("Deal not found.", 404);
    }

    if (deal.farmerId !== session.id && deal.dealerId !== session.id) {
      return fail("You can only review deals you participated in.", 403);
    }

    if (deal.status !== "Completed" && deal.status !== "Picked Up & Paid") {
      return fail("Reviews can only be submitted after pickup/payment or deal completion.", 400);
    }

    const revieweeId = deal.farmerId === session.id ? deal.dealerId : deal.farmerId;

    const existing = await prisma.review.findUnique({
      where: {
        dealId_reviewerId: {
          dealId: deal.id,
          reviewerId: session.id,
        },
      },
    });

    if (existing) {
      return fail("You have already reviewed this deal. You can edit your existing review.", 409);
    }

    const overallRating = Number(
      (
        data.paymentPromptness * 0.35 +
        data.onTimePickup * 0.3 +
        data.qualityAccuracy * 0.35
      ).toFixed(2)
    );

    const review = await prisma.review.create({
      data: {
        dealId: deal.id,
        reviewerId: session.id,
        revieweeId,
        paymentPromptness: data.paymentPromptness,
        onTimePickup: data.onTimePickup,
        qualityAccuracy: data.qualityAccuracy,
        overallRating,
        comment: data.comment,
      },
      include: {
        reviewer: { select: { id: true, name: true, role: true } },
        reviewee: { select: { id: true, name: true, role: true } },
      },
    });

    await recalculateUserTrustScore(revieweeId);
    return ok({ review }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
