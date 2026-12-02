import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { reviewUpdateSchema } from "@/lib/validation";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { recalculateUserTrustScore } from "@/lib/trust";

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

    const existing = await prisma.review.findUnique({ where: { id } });
    if (!existing) {
      return fail("Review not found.", 404);
    }

    if (existing.reviewerId !== session.id && session.role !== "ADMIN") {
      return fail("You are not authorized to edit this review.", 403);
    }

    const body = await req.json();
    const data = reviewUpdateSchema.parse(body);

    const paymentPromptness = data.paymentPromptness ?? existing.paymentPromptness;
    const onTimePickup = data.onTimePickup ?? existing.onTimePickup;
    const qualityAccuracy = data.qualityAccuracy ?? existing.qualityAccuracy;
    const overallRating = Number(
      (paymentPromptness * 0.35 + onTimePickup * 0.3 + qualityAccuracy * 0.35).toFixed(2)
    );

    const review = await prisma.review.update({
      where: { id },
      data: {
        paymentPromptness,
        onTimePickup,
        qualityAccuracy,
        overallRating,
        ...(data.comment !== undefined ? { comment: data.comment } : {}),
      },
    });

    await recalculateUserTrustScore(existing.revieweeId);
    return ok({ review });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const session = await getSessionUser();
    if (!session) {
      return fail("Authentication required.", 401);
    }

    const existing = await prisma.review.findUnique({ where: { id } });
    if (!existing) {
      return fail("Review not found.", 404);
    }

    if (existing.reviewerId !== session.id && session.role !== "ADMIN") {
      return fail("You are not authorized to delete this review.", 403);
    }

    await prisma.review.delete({ where: { id } });
    await recalculateUserTrustScore(existing.revieweeId);
    return ok({ deleted: true, id });
  } catch (err) {
    return handleApiError(err);
  }
}
