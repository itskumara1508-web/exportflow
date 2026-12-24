import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { runBuyerDiscovery } from "@/lib/discovery";
import { insertLeadsWithDedup } from "@/lib/dedup";

const discoverSchema = z.object({
  productKeyword: z.string().min(1).max(120),
  country: z.string().min(1).max(100).default("United States"),
  state: z.string().max(100).optional().default(""),
  city: z.string().max(100).optional().default(""),
  source: z.enum([
    "Google Maps",
    "LinkedIn",
    "Business Directories",
    "Company Websites",
  ]),
});

export async function GET() {
  try {
    const runs = await prisma.discoveryRun.findMany({
      orderBy: { createdAt: "desc" },
      take: 15,
    });
    return NextResponse.json({
      runs: runs.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
    });
  } catch (err) {
    console.error("Discover GET error:", err);
    return NextResponse.json({ error: "Failed to load discovery history" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = discoverSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid discovery query", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { leads, mode, note } = await runBuyerDiscovery(parsed.data);
    const dedupResult = await insertLeadsWithDedup(leads, parsed.data.source);

    const run = await prisma.discoveryRun.create({
      data: {
        productKeyword: parsed.data.productKeyword,
        country: parsed.data.country,
        state: parsed.data.state,
        city: parsed.data.city,
        source: parsed.data.source,
        foundCount: leads.length,
        addedCount: dedupResult.added.length,
        duplicateCount: dedupResult.duplicates.length,
        mode,
      },
    });

    return NextResponse.json({
      run: { ...run, createdAt: run.createdAt.toISOString() },
      mode,
      note,
      foundCount: leads.length,
      added: dedupResult.added,
      duplicates: dedupResult.duplicates,
      leads,
    });
  } catch (err) {
    console.error("Discover POST error:", err);
    return NextResponse.json({ error: "Discovery search failed" }, { status: 500 });
  }
}
