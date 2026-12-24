import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getWebsiteDomainForDedup, normalizeEmail, normalizeWebsite } from "@/lib/domain";

const updateSchema = z.object({
  companyName: z.string().min(1).max(200).optional(),
  contactPerson: z.string().max(150).optional(),
  title: z.string().max(150).optional(),
  productCategory: z.string().max(120).optional(),
  country: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  city: z.string().max(100).optional(),
  phone: z.string().max(60).optional(),
  email: z.string().email().max(200).optional(),
  website: z.string().max(300).optional(),
  emailStatus: z.enum(["Valid", "Invalid", "Pending"]).optional(),
  buyerType: z
    .enum(["B2B Buyer", "Wholesaler", "Retailer", "Individual", "Unclassified"])
    .optional(),
  outreachStatus: z
    .enum(["Not Contacted", "Email Sent", "Cold Called", "Replied", "Qualified"])
    .optional(),
  lastFollowUpDate: z.string().nullable().optional(),
  notes: z.string().max(1000).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid update payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data: Record<string, unknown> = { ...parsed.data };
    if (typeof parsed.data.email === "string") {
      data.email = normalizeEmail(parsed.data.email);
    }
    if (typeof parsed.data.website === "string") {
      data.website = normalizeWebsite(parsed.data.website);
      data.websiteDomain = getWebsiteDomainForDedup(parsed.data.website);
    }
    if (parsed.data.lastFollowUpDate !== undefined) {
      data.lastFollowUpDate = parsed.data.lastFollowUpDate
        ? new Date(parsed.data.lastFollowUpDate)
        : null;
    } else if (
      parsed.data.outreachStatus &&
      parsed.data.outreachStatus !== "Not Contacted"
    ) {
      data.lastFollowUpDate = new Date();
    }

    const updated = await prisma.buyer.update({
      where: { id },
      data,
    });

    return NextResponse.json({
      buyer: {
        ...updated,
        lastFollowUpDate: updated.lastFollowUpDate?.toISOString() ?? null,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  } catch (err) {
    console.error("Buyer PATCH error:", err);
    return NextResponse.json({ error: "Failed to update buyer" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await prisma.buyer.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Buyer DELETE error:", err);
    return NextResponse.json({ error: "Failed to delete buyer" }, { status: 500 });
  }
}
