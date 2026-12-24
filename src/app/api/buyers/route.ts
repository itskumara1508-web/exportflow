import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { insertLeadsWithDedup } from "@/lib/dedup";
import type { Prisma } from "@prisma/client";

const createBuyerSchema = z.object({
  companyName: z.string().min(1).max(200),
  contactPerson: z.string().max(150).optional(),
  title: z.string().max(150).optional(),
  productCategory: z.string().max(120).optional(),
  country: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  city: z.string().max(100).optional(),
  phone: z.string().max(60).optional(),
  email: z.string().email().max(200),
  website: z.string().max(300).optional(),
  sourcePlatform: z.string().max(80).optional(),
  notes: z.string().max(1000).optional(),
});

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const q = sp.get("q")?.trim() || "";
  const emailStatus = sp.get("emailStatus")?.trim() || "";
  const buyerType = sp.get("buyerType")?.trim() || "";
  const sourcePlatform = sp.get("sourcePlatform")?.trim() || "";
  const outreachStatus = sp.get("outreachStatus")?.trim() || "";
  const country = sp.get("country")?.trim() || "";

  try {

    const where: Prisma.BuyerWhereInput = {};

    if (q) {
      where.OR = [
        { companyName: { contains: q } },
        { contactPerson: { contains: q } },
        { email: { contains: q } },
        { productCategory: { contains: q } },
        { city: { contains: q } },
        { state: { contains: q } },
        { country: { contains: q } },
        { title: { contains: q } },
      ];
    }
    if (emailStatus && emailStatus !== "All") where.emailStatus = emailStatus;
    if (buyerType && buyerType !== "All") where.buyerType = buyerType;
    if (sourcePlatform && sourcePlatform !== "All") where.sourcePlatform = sourcePlatform;
    if (outreachStatus && outreachStatus !== "All") where.outreachStatus = outreachStatus;
    if (country && country !== "All") where.country = country;

    const buyers = await prisma.buyer.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      buyers: buyers.map((b) => ({
        ...b,
        lastFollowUpDate: b.lastFollowUpDate?.toISOString() ?? null,
        createdAt: b.createdAt.toISOString(),
        updatedAt: b.updatedAt.toISOString(),
      })),
      total: buyers.length,
    });
  } catch (err) {
    console.error("Buyers GET error:", err);
    return NextResponse.json({ error: "Failed to fetch buyers" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = createBuyerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid buyer input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const result = await insertLeadsWithDedup([parsed.data], parsed.data.sourcePlatform || "Manual");
    if (result.duplicates.length > 0) {
      return NextResponse.json(
        {
          error: `Duplicate blocked (${result.duplicates[0].reason})`,
          duplicate: result.duplicates[0],
        },
        { status: 409 }
      );
    }

    const created = await prisma.buyer.findUnique({ where: { id: result.added[0].id } });
    return NextResponse.json({ buyer: created }, { status: 201 });
  } catch (err) {
    console.error("Buyers POST error:", err);
    return NextResponse.json({ error: "Failed to add buyer" }, { status: 500 });
  }
}
