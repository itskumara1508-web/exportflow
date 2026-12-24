import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validateEmailAddress } from "@/lib/email-validator";

const bodySchema = z.object({
  buyerIds: z.array(z.string()).optional(),
  onlyPending: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const raw = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(raw);
    const buyerIds = parsed.success ? parsed.data.buyerIds : undefined;
    const onlyPending = parsed.success ? parsed.data.onlyPending : false;

    const where =
      buyerIds && buyerIds.length > 0
        ? { id: { in: buyerIds } }
        : onlyPending
        ? { emailStatus: "Pending" }
        : {};

    const targets = await prisma.buyer.findMany({ where });
    if (targets.length === 0) {
      return NextResponse.json({
        checked: 0,
        validCount: 0,
        invalidCount: 0,
        results: [],
      });
    }

    let validCount = 0;
    let invalidCount = 0;
    const results = [];

    for (const buyer of targets) {
      const check = await validateEmailAddress(buyer.email);
      await prisma.buyer.update({
        where: { id: buyer.id },
        data: {
          emailStatus: check.status,
          emailValidationReason: check.reason,
        },
      });
      if (check.status === "Valid") validCount++;
      else invalidCount++;
      results.push({
        id: buyer.id,
        companyName: buyer.companyName,
        email: buyer.email,
        status: check.status,
        reason: check.reason,
        checkedMx: check.checkedMx,
      });
    }

    return NextResponse.json({
      checked: targets.length,
      validCount,
      invalidCount,
      results,
    });
  } catch (err) {
    console.error("Validate POST error:", err);
    return NextResponse.json({ error: "Email validation failed" }, { status: 500 });
  }
}
