import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getIntegrationStatus } from "@/lib/config";

export async function GET() {
  try {
    const [buyers, emailLogs, duplicateLogs, discoveryRuns, integrations] =
      await Promise.all([
        prisma.buyer.findMany({ orderBy: { createdAt: "desc" } }),
        prisma.emailLog.findMany({ orderBy: { sentAt: "desc" }, take: 20 }),
        prisma.duplicateLog.findMany({ orderBy: { blockedAt: "desc" }, take: 20 }),
        prisma.discoveryRun.findMany({ orderBy: { createdAt: "desc" }, take: 10 }),
        getIntegrationStatus(),
      ]);

    const totalLeads = buyers.length;
    const validEmails = buyers.filter((b) => b.emailStatus === "Valid").length;
    const pendingValidation = buyers.filter((b) => b.emailStatus === "Pending").length;
    const b2bQualified = buyers.filter((b) =>
      ["B2B Buyer", "Wholesaler", "Retailer"].includes(b.buyerType)
    ).length;
    const duplicatesBlocked = await prisma.duplicateLog.count();
    const emailsSent = await prisma.emailLog.count({
      where: { status: { in: ["Sent", "Simulated"] } },
    });
    const repliedOrQualified = buyers.filter((b) =>
      ["Replied", "Qualified"].includes(b.outreachStatus)
    ).length;
    const contactedCount = buyers.filter(
      (b) => b.outreachStatus !== "Not Contacted"
    ).length;
    const responseRate =
      contactedCount > 0 ? Math.round((repliedOrQualified / contactedCount) * 1000) / 10 : 0;

    // Group by source platform
    const sourceMap = new Map<string, number>();
    for (const b of buyers) {
      sourceMap.set(b.sourcePlatform, (sourceMap.get(b.sourcePlatform) || 0) + 1);
    }
    const bySource = Array.from(sourceMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    // Group by state/country
    const locMap = new Map<string, number>();
    for (const b of buyers) {
      const label = b.state
        ? `${b.state}, ${b.country === "United States" ? "US" : b.country}`
        : b.country || "Unknown";
      locMap.set(label, (locMap.get(label) || 0) + 1);
    }
    const byLocation = Array.from(locMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    // Group by outreach status
    const outreachMap = new Map<string, number>();
    for (const b of buyers) {
      outreachMap.set(b.outreachStatus, (outreachMap.get(b.outreachStatus) || 0) + 1);
    }
    const byOutreach = Array.from(outreachMap.entries()).map(([name, count]) => ({
      name,
      count,
    }));

    // Build unified recent activity feed
    const activity = [
      ...emailLogs.map((log) => ({
        id: `email-${log.id}`,
        type: "email" as const,
        title: `${log.status === "Simulated" ? "Simulated email to" : log.status === "Failed" ? "Failed email to" : "Sent email to"} ${log.companyName}`,
        subtitle: `${log.recipientEmail} · ${log.subject}`,
        status: log.status,
        timestamp: log.sentAt.toISOString(),
      })),
      ...duplicateLogs.map((d) => ({
        id: `dup-${d.id}`,
        type: "duplicate" as const,
        title: `Blocked duplicate: ${d.companyName}`,
        subtitle: `${d.reason} · ${d.email} (${d.sourcePlatform})`,
        status: "Duplicate",
        timestamp: d.blockedAt.toISOString(),
      })),
      ...discoveryRuns.map((r) => ({
        id: `run-${r.id}`,
        type: "discovery" as const,
        title: `Discovery: "${r.productKeyword}" in ${r.city || r.state || r.country}`,
        subtitle: `${r.source} · Added ${r.addedCount}, blocked ${r.duplicateCount} dupes`,
        status: r.mode === "live" ? "Live" : "Demo",
        timestamp: r.createdAt.toISOString(),
      })),
    ]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 12);

    return NextResponse.json({
      kpis: {
        totalLeads,
        validEmails,
        b2bQualified,
        duplicatesBlocked,
        emailsSent,
        responseRate,
        repliedOrQualified,
        pendingValidation,
      },
      charts: {
        bySource,
        byLocation,
        byOutreach,
      },
      recentActivity: activity,
      recentEmails: emailLogs.map((l) => ({ ...l, sentAt: l.sentAt.toISOString() })),
      integrations,
    });
  } catch (err) {
    console.error("Dashboard GET error:", err);
    return NextResponse.json({ error: "Failed to load dashboard metrics" }, { status: 500 });
  }
}
