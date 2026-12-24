import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { buildCsv } from "@/lib/csv";
import type { Prisma } from "@prisma/client";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const q = sp.get("q")?.trim() || "";
  const emailStatus = sp.get("emailStatus")?.trim() || "";
  const buyerType = sp.get("buyerType")?.trim() || "";
  const sourcePlatform = sp.get("sourcePlatform")?.trim() || "";
  const outreachStatus = sp.get("outreachStatus")?.trim() || "";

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
      ];
    }
    if (emailStatus && emailStatus !== "All") where.emailStatus = emailStatus;
    if (buyerType && buyerType !== "All") where.buyerType = buyerType;
    if (sourcePlatform && sourcePlatform !== "All") where.sourcePlatform = sourcePlatform;
    if (outreachStatus && outreachStatus !== "All") where.outreachStatus = outreachStatus;

    const buyers = await prisma.buyer.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    const headers = [
      "Company Name",
      "Contact Person",
      "Title",
      "Product Category",
      "Country",
      "State",
      "City",
      "Phone",
      "Email",
      "Website",
      "Email Status",
      "Buyer Type",
      "Source Platform",
      "Outreach Status",
      "Last Follow-Up Date",
      "Notes",
    ];

    const rows = buyers.map((b) => [
      b.companyName,
      b.contactPerson,
      b.title,
      b.productCategory,
      b.country,
      b.state,
      b.city,
      b.phone,
      b.email,
      b.website,
      b.emailStatus,
      b.buyerType,
      b.sourcePlatform,
      b.outreachStatus,
      b.lastFollowUpDate ? b.lastFollowUpDate.toISOString().split("T")[0] : "",
      b.notes,
    ]);

    const csv = buildCsv(headers, rows);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="exportflow-buyers-${new Date()
          .toISOString()
          .slice(0, 10)}.csv"`,
      },
    });
  } catch (err) {
    console.error("Export GET error:", err);
    return NextResponse.json({ error: "Failed to export CSV" }, { status: 500 });
  }
}
