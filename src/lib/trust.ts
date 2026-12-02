import { prisma } from "./prisma";

export const MIDDLEMAN_DEDUCTION_RATE = 0.12; // 12% typical middleman/arhatiya commission & mandi fees

export function calculateMiddlemanRate(mandiBenchmarkPrice: number): number {
  return Math.round(mandiBenchmarkPrice * (1 - MIDDLEMAN_DEDUCTION_RATE));
}

export function calculateProfitSaved(
  agreedPrice: number,
  mandiBenchmarkPrice: number,
  quantity: number
): number {
  const middlemanNet = mandiBenchmarkPrice * (1 - MIDDLEMAN_DEDUCTION_RATE);
  return Math.max(0, Math.round((agreedPrice - middlemanNet) * quantity));
}

export interface TrustScoreBreakdown {
  trustScore: number;
  trustVerificationPts: number;
  trustDealsPts: number;
  trustRatingPts: number;
  avgPaymentRating: number;
  avgPickupRating: number;
  avgQualityRating: number;
  completedDealsCount: number;
  reviewsCount: number;
}

export function computeTrustBreakdown(params: {
  verificationStatus: string;
  completedDealsCount: number;
  reviews: Array<{
    paymentPromptness: number;
    onTimePickup: number;
    qualityAccuracy: number;
  }>;
}): TrustScoreBreakdown {
  const trustVerificationPts = params.verificationStatus === "Verified" ? 20 : 0;
  const trustDealsPts = Math.min(30, params.completedDealsCount * 6);
  const reviewsCount = params.reviews.length;

  let avgPaymentRating = 0;
  let avgPickupRating = 0;
  let avgQualityRating = 0;
  let trustRatingPts = 0;

  if (reviewsCount > 0) {
    const sumPay = params.reviews.reduce((acc, r) => acc + r.paymentPromptness, 0);
    const sumPick = params.reviews.reduce((acc, r) => acc + r.onTimePickup, 0);
    const sumQual = params.reviews.reduce((acc, r) => acc + r.qualityAccuracy, 0);

    avgPaymentRating = Number((sumPay / reviewsCount).toFixed(2));
    avgPickupRating = Number((sumPick / reviewsCount).toFixed(2));
    avgQualityRating = Number((sumQual / reviewsCount).toFixed(2));

    // Weighted rating: Payment Promptness (35%), On-Time Pickup (30%), Quality & Weight Accuracy (35%)
    const weightedStars =
      avgPaymentRating * 0.35 + avgPickupRating * 0.3 + avgQualityRating * 0.35;
    trustRatingPts = Math.min(50, Math.round((weightedStars / 5) * 50));
  }

  const trustScore = Math.min(100, trustVerificationPts + trustDealsPts + trustRatingPts);

  return {
    trustScore,
    trustVerificationPts,
    trustDealsPts,
    trustRatingPts,
    avgPaymentRating,
    avgPickupRating,
    avgQualityRating,
    completedDealsCount: params.completedDealsCount,
    reviewsCount,
  };
}

/**
 * Recalculates and persists a user's dynamic Trust Score (0-100) in SQLite.
 */
export async function recalculateUserTrustScore(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, verificationStatus: true },
  });
  if (!user) return null;

  const [completedDealsCount, reviews] = await Promise.all([
    prisma.deal.count({
      where: {
        status: "Completed",
        OR: [{ farmerId: userId }, { dealerId: userId }],
      },
    }),
    prisma.review.findMany({
      where: { revieweeId: userId },
      select: {
        paymentPromptness: true,
        onTimePickup: true,
        qualityAccuracy: true,
      },
    }),
  ]);

  const breakdown = computeTrustBreakdown({
    verificationStatus: user.verificationStatus,
    completedDealsCount,
    reviews,
  });

  return prisma.user.update({
    where: { id: userId },
    data: breakdown,
  });
}
