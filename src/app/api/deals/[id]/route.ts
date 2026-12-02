import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { dealUpdateSchema } from "@/lib/validation";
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

    const existing = await prisma.deal.findUnique({ where: { id } });
    if (!existing) {
      return fail("Deal not found.", 404);
    }

    const isParticipant =
      existing.farmerId === session.id || existing.dealerId === session.id;
    const isAdmin = session.role === "ADMIN";
    if (!isParticipant && !isAdmin) {
      return fail("You are not authorized to update this deal.", 403);
    }

    const body = await req.json();
    const data = dealUpdateSchema.parse(body);

    const updated = await prisma.$transaction(async (tx) => {
      const deal = await tx.deal.update({
        where: { id },
        data: {
          status: data.status,
          ...(data.paymentRef !== undefined ? { paymentRef: data.paymentRef || null } : {}),
          ...(data.notes !== undefined ? { notes: data.notes || null } : {}),
        },
      });

      if (data.status === "Completed") {
        await tx.cropLot.update({
          where: { id: existing.lotId },
          data: { status: "Sold" },
        });
      } else if (data.status === "Cancelled") {
        await tx.cropLot.update({
          where: { id: existing.lotId },
          data: { status: "Available" },
        });
      }

      return deal;
    });

    await Promise.all([
      recalculateUserTrustScore(existing.farmerId),
      recalculateUserTrustScore(existing.dealerId),
    ]);

    return ok({ deal: updated });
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

    const existing = await prisma.deal.findUnique({ where: { id } });
    if (!existing) {
      return fail("Deal not found.", 404);
    }

    const isParticipant =
      existing.farmerId === session.id || existing.dealerId === session.id;
    const isAdmin = session.role === "ADMIN";

    if (!isParticipant && !isAdmin) {
      return fail("You are not authorized to delete this deal.", 403);
    }

    if (existing.status !== "Cancelled" && !isAdmin) {
      return fail("Only Cancelled deals can be deleted by participants. Cancel the deal first or contact Admin.", 400);
    }

    await prisma.$transaction(async (tx) => {
      await tx.deal.delete({ where: { id } });
      await tx.cropLot.update({
        where: { id: existing.lotId },
        data: { status: "Available" },
      });
    });

    await Promise.all([
      recalculateUserTrustScore(existing.farmerId),
      recalculateUserTrustScore(existing.dealerId),
    ]);

    return ok({ deleted: true, id });
  } catch (err) {
    return handleApiError(err);
  }
}
