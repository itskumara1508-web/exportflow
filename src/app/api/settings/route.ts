import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  SETTING_KEYS,
  getAllSettingsForUI,
  getIntegrationStatus,
  isSecretKey,
} from "@/lib/config";

const updateSettingsSchema = z.object({
  settings: z.record(z.string(), z.string()),
});

export async function GET() {
  try {
    const [settings, integrations] = await Promise.all([
      getAllSettingsForUI(),
      getIntegrationStatus(),
    ]);
    return NextResponse.json({ settings, integrations });
  } catch (err) {
    console.error("Settings GET error:", err);
    return NextResponse.json({ error: "Failed to load settings" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = updateSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid settings payload" }, { status: 400 });
    }

    const allowedKeys = new Set<string>(SETTING_KEYS);
    let updatedCount = 0;

    for (const [key, rawValue] of Object.entries(parsed.data.settings)) {
      if (!allowedKeys.has(key)) continue;
      const value = rawValue.trim();

      // Skip masked placeholders so saving unrelated settings doesn't overwrite secrets
      if (isSecretKey(key) && value.includes("•")) {
        continue;
      }

      if (value === "" && isSecretKey(key)) {
        // Explicit clear only when field sent empty and user chose clear — skip blank inputs by default?
        // Actually allow clearing via dedicated clear action or empty string
        continue;
      }

      await prisma.appSetting.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      });
      updatedCount++;
    }

    const [settings, integrations] = await Promise.all([
      getAllSettingsForUI(),
      getIntegrationStatus(),
    ]);

    return NextResponse.json({ ok: true, updatedCount, settings, integrations });
  } catch (err) {
    console.error("Settings POST error:", err);
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const key = request.nextUrl.searchParams.get("key") || "";
    const allowedKeys = new Set<string>(SETTING_KEYS);
    if (!allowedKeys.has(key)) {
      return NextResponse.json({ error: "Invalid setting key" }, { status: 400 });
    }
    await prisma.appSetting.deleteMany({ where: { key } });
    const [settings, integrations] = await Promise.all([
      getAllSettingsForUI(),
      getIntegrationStatus(),
    ]);
    return NextResponse.json({ ok: true, settings, integrations });
  } catch (err) {
    console.error("Settings DELETE error:", err);
    return NextResponse.json({ error: "Failed to clear setting" }, { status: 500 });
  }
}
