import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { cropLotUpdateSchema } from "@/lib/validation";
import { fail, handleApiError, ok } from "@/lib/api-response";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const lot = await prisma.cropLot.findUnique({
      where: { id },
      include: {
        farmer: {
          select: {
            id: true,
            name: true,
            district: true,
            state: true,
            villageOrCity: true,
            verificationStatus: true,
            kisanId: true,
            farmSizeAcres: true,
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
        offers: {
          orderBy: { createdAt: "desc" },
          include: {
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
        },
      },
    });

    if (!lot) {
      return fail("Crop lot not found.", 404);
    }

    return ok({ lot });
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

    const existing = await prisma.cropLot.findUnique({ where: { id } });
    if (!existing) {
      return fail("Crop lot not found.", 404);
    }

    const isOwner = existing.farmerId === session.id;
    const isAdmin = session.role === "ADMIN";
    if (!isOwner && !isAdmin) {
      return fail("You are not authorized to edit this crop lot.", 403);
    }

    if (existing.status === "Sold" && !isAdmin) {
      return fail("Sold crop lots cannot be edited.", 400);
    }

    const body = await req.json();
    const data = cropLotUpdateSchema.parse(body);

    const lot = await prisma.cropLot.update({
      where: { id },
      data: {
        ...(data.cropName !== undefined ? { cropName: data.cropName } : {}),
        ...(data.category !== undefined ? { category: data.category } : {}),
        ...(data.quantity !== undefined ? { quantity: data.quantity } : {}),
        ...(data.unit !== undefined ? { unit: data.unit } : {}),
        ...(data.grade !== undefined ? { grade: data.grade } : {}),
        ...(data.harvestDate !== undefined ? { harvestDate: new Date(data.harvestDate) } : {}),
        ...(data.mandiBenchmarkPrice !== undefined
          ? { mandiBenchmarkPrice: data.mandiBenchmarkPrice }
          : {}),
        ...(data.askingPrice !== undefined ? { askingPrice: data.askingPrice } : {}),
        ...(data.district !== undefined ? { district: data.district } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
      },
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
        offers: true,
      },
    });

    return ok({ lot });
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

    const existing = await prisma.cropLot.findUnique({
      where: { id },
      include: { deals: true },
    });
    if (!existing) {
      return fail("Crop lot not found.", 404);
    }

    const isOwner = existing.farmerId === session.id;
    const isAdmin = session.role === "ADMIN";
    if (!isOwner && !isAdmin) {
      return fail("You are not authorized to delete this crop lot.", 403);
    }

    const hasActiveDeal = existing.deals.some((d) => d.status !== "Cancelled");
    if (existing.status === "Sold" || (hasActiveDeal && !isAdmin)) {
      return fail("Cannot delete a crop lot with an active or completed deal.", 400);
    }

    await prisma.cropLot.delete({ where: { id } });
    return ok({ deleted: true, id });
  } catch (err) {
    return handleApiError(err);
  }
}
