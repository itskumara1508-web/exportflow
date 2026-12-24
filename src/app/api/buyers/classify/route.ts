import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { classifyLeadWithAI } from "@/lib/ai-classifier";

const bodySchema = z.object({
  buyerIds: z.array(z.string()).optional(),
  onlyUnclassified: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const raw = await request.json().catch(() => ({}));
    const parsed = bodySchema.safeParse(raw);
    const buyerIds = parsed.success ? parsed.data.buyerIds : undefined;
    const onlyUnclassified = parsed.success ? parsed.data.onlyUnclassified : false;

    const where =
      buyerIds && buyerIds.length > 0
        ? { id: { in: buyerIds } }
        : onlyUnclassified
        ? { buyerType: "Unclassified" }
        : {};

    const targets = await prisma.buyer.findMany({ where });
    if (targets.length === 0) {
      return NextResponse.json({
        classified: 0,
        mode: "mock",
        results: [],
      });
    }

    let usedGemini = false;
    const results = [];

    for (const buyer of targets) {
      const res = await classifyLeadWithAI({
        companyName: buyer.companyName,
        contactPerson: buyer.contactPerson,
        title: buyer.title,
        email: buyer.email,
        website: buyer.website,
        productCategory: buyer.productCategory,
      });

      if (res.mode === "gemini") usedGemini = true;

      await prisma.buyer.update({
        where: { id: buyer.id },
        data: {
          buyerType: res.buyerType,
          aiConfidence: res.confidence,
          aiRationale: res.rationale,
        },
      });

      results.push({
        id: buyer.id,
        companyName: buyer.companyName,
        buyerType: res.buyerType,
        confidence: res.confidence,
        rationale: res.rationale,
        mode: res.mode,
      });
    }

    return NextResponse.json({
      classified: targets.length,
      mode: usedGemini ? "gemini" : "mock",
      results,
    });
  } catch (err) {
    console.error("Classify POST error:", err);
    return NextResponse.json({ error: "AI classification failed" }, { status: 500 });
  }
}
