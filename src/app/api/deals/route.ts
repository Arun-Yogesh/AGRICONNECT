import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return fail("Authentication required.", 401);
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");

    const where: Record<string, unknown> = {};
    if (status && status !== "ALL") {
      where.status = status;
    }
    if (session.role === "FARMER") {
      where.farmerId = session.id;
    } else if (session.role === "DEALER") {
      where.dealerId = session.id;
    }

    const deals = await prisma.deal.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        lot: {
          select: {
            id: true,
            cropName: true,
            category: true,
            grade: true,
            district: true,
            unit: true,
            status: true,
          },
        },
        farmer: {
          select: {
            id: true,
            name: true,
            district: true,
            state: true,
            verificationStatus: true,
            trustScore: true,
            phone: true,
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
            trustScore: true,
            phone: true,
          },
        },
        reviews: {
          include: {
            reviewer: { select: { id: true, name: true, role: true } },
            reviewee: { select: { id: true, name: true, role: true } },
          },
        },
      },
    });

    return ok({ deals });
  } catch (err) {
    return handleApiError(err);
  }
}
