import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getConfigValue, getIntegrationStatus } from "@/lib/config";

export async function GET() {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [logs, sentToday, dailyLimitStr, delayStr, integrations] = await Promise.all([
      prisma.emailLog.findMany({ orderBy: { sentAt: "desc" }, take: 50 }),
      prisma.emailLog.count({
        where: {
          sentAt: { gte: startOfDay },
          status: { in: ["Sent", "Simulated"] },
        },
      }),
      getConfigValue("DAILY_SEND_LIMIT"),
      getConfigValue("SEND_DELAY_SECONDS"),
      getIntegrationStatus(),
    ]);

    return NextResponse.json({
      logs: logs.map((l) => ({ ...l, sentAt: l.sentAt.toISOString() })),
      sentToday,
      defaultDailyLimit: Number(dailyLimitStr) || 25,
      defaultDelaySeconds: Number(delayStr) || 5,
      integrations,
    });
  } catch (err) {
    console.error("Outreach logs GET error:", err);
    return NextResponse.json({ error: "Failed to load outreach logs" }, { status: 500 });
  }
}
