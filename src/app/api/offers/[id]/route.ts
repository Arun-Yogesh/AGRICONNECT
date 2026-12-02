import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { offerUpdateSchema } from "@/lib/validation";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { calculateProfitSaved } from "@/lib/trust";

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

    const offer = await prisma.offer.findUnique({
      where: { id },
      include: { lot: true },
    });
    if (!offer) {
      return fail("Offer not found.", 404);
    }

    const isFarmerOwner = offer.lot.farmerId === session.id;
    const isDealerOwner = offer.dealerId === session.id;
    const isAdmin = session.role === "ADMIN";

    if (!isFarmerOwner && !isDealerOwner && !isAdmin) {
      return fail("You are not authorized to update this offer.", 403);
    }

    const body = await req.json();
    const data = offerUpdateSchema.parse(body);
    const action = data.action || "EDIT";

    if (offer.status === "Accepted") {
      return fail("Accepted offers cannot be modified.", 400);
    }

    if (action === "EDIT") {
      if (!isDealerOwner && !isAdmin) {
        return fail("Only the Dealer who sent the offer can edit it.", 403);
      }
      if (offer.status !== "Pending" && offer.status !== "Countered") {
        return fail("Only pending or countered offers can be edited.", 400);
      }
      if (data.quantity !== undefined && data.quantity > offer.lot.quantity) {
        return fail(
          `Quantity cannot exceed available lot quantity (${offer.lot.quantity} ${offer.lot.unit}).`,
          400
        );
      }

      const updated = await prisma.offer.update({
        where: { id },
        data: {
          ...(data.offerPrice !== undefined ? { offerPrice: data.offerPrice } : {}),
          ...(data.quantity !== undefined ? { quantity: data.quantity } : {}),
          ...(data.pickupDate !== undefined ? { pickupDate: new Date(data.pickupDate) } : {}),
          ...(data.notes !== undefined ? { notes: data.notes || null } : {}),
          status: "Pending",
          counterPrice: null,
          counterNotes: null,
        },
        include: { lot: true, dealer: { select: { id: true, name: true, verificationStatus: true, trustScore: true } } },
      });

      return ok({ offer: updated });
    }

    if (action === "COUNTER") {
      if (!isFarmerOwner && !isAdmin) {
        return fail("Only the Farmer owning this lot can counter an offer.", 403);
      }
      if (!data.counterPrice) {
        return fail("Counter price is required.", 400);
      }
      const updated = await prisma.offer.update({
        where: { id },
        data: {
          counterPrice: data.counterPrice,
          counterNotes: data.counterNotes || null,
          status: "Countered",
        },
      });
      return ok({ offer: updated });
    }

    if (action === "REJECT") {
      if (!isFarmerOwner && !isAdmin) {
        return fail("Only the Farmer owning this lot can reject an offer.", 403);
      }
      const updated = await prisma.offer.update({
        where: { id },
        data: { status: "Rejected" },
      });
      return ok({ offer: updated });
    }

    if (action === "WITHDRAW") {
      if (!isDealerOwner && !isAdmin) {
        return fail("Only the Dealer who sent the offer can withdraw it.", 403);
      }
      const updated = await prisma.offer.update({
        where: { id },
        data: { status: "Withdrawn" },
      });
      return ok({ offer: updated });
    }

    if (action === "ACCEPT") {
      if (offer.lot.status !== "Available") {
        return fail("This crop lot is no longer available.", 400);
      }

      if (offer.status === "Countered") {
        if (!isDealerOwner && !isFarmerOwner && !isAdmin) {
          return fail("Forbidden.", 403);
        }
      } else if (offer.status === "Pending") {
        if (!isFarmerOwner && !isAdmin) {
          return fail("Only the Farmer can accept a pending dealer offer.", 403);
        }
      } else {
        return fail(`Cannot accept an offer with status "${offer.status}".`, 400);
      }

      const agreedPrice =
        offer.status === "Countered" && offer.counterPrice
          ? offer.counterPrice
          : offer.offerPrice;

      const totalAmount = Math.round(agreedPrice * offer.quantity);
      const profitSaved = calculateProfitSaved(
        agreedPrice,
        offer.lot.mandiBenchmarkPrice,
        offer.quantity
      );

      const result = await prisma.$transaction(async (tx) => {
        const acceptedOffer = await tx.offer.update({
          where: { id: offer.id },
          data: {
            offerPrice: agreedPrice,
            status: "Accepted",
          },
        });

        await tx.offer.updateMany({
          where: {
            lotId: offer.lotId,
            id: { not: offer.id },
            status: { in: ["Pending", "Countered"] },
          },
          data: { status: "Rejected" },
        });

        await tx.cropLot.update({
          where: { id: offer.lotId },
          data: { status: "Reserved" },
        });

        const deal = await tx.deal.create({
          data: {
            lotId: offer.lotId,
            offerId: offer.id,
            farmerId: offer.lot.farmerId,
            dealerId: offer.dealerId,
            agreedPrice,
            mandiBenchmarkPrice: offer.lot.mandiBenchmarkPrice,
            quantity: offer.quantity,
            unit: offer.lot.unit,
            totalAmount,
            profitSaved,
            pickupDate: offer.pickupDate,
            status: "Accepted",
            notes: offer.notes || offer.counterNotes || null,
          },
        });

        return { acceptedOffer, deal };
      });

      return ok({ offer: result.acceptedOffer, deal: result.deal });
    }

    return fail("Unsupported offer action.", 400);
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

    const offer = await prisma.offer.findUnique({ where: { id } });
    if (!offer) {
      return fail("Offer not found.", 404);
    }

    const isOwner = offer.dealerId === session.id;
    const isAdmin = session.role === "ADMIN";
    if (!isOwner && !isAdmin) {
      return fail("You are not authorized to delete this offer.", 403);
    }
    if (offer.status === "Accepted" && !isAdmin) {
      return fail("Cannot withdraw an offer that has already been accepted.", 400);
    }

    await prisma.offer.delete({ where: { id } });
    return ok({ deleted: true, id });
  } catch (err) {
    return handleApiError(err);
  }
}
