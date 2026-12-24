import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { renderTemplate, sendOutreachEmail } from "@/lib/mailer";
import { getIntegrationStatus } from "@/lib/config";

const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const buyerIdsRaw = String(formData.get("buyerIds") || "[]");
    const subjectTemplate = String(formData.get("subject") || "").trim();
    const bodyTemplate = String(formData.get("body") || "").trim();
    const campaignName = String(formData.get("campaignName") || "US Export Campaign").trim();
    const dailyLimit = Math.max(1, Math.min(200, Number(formData.get("dailyLimit")) || 25));
    const delaySeconds = Math.max(0, Math.min(60, Number(formData.get("delaySeconds")) || 5));
    const attachmentFile = formData.get("attachment");

    let buyerIds: string[] = [];
    try {
      const parsed = JSON.parse(buyerIdsRaw);
      if (Array.isArray(parsed)) buyerIds = parsed.filter((x) => typeof x === "string");
    } catch {
      return NextResponse.json({ error: "Invalid buyerIds list" }, { status: 400 });
    }

    if (buyerIds.length === 0) {
      return NextResponse.json({ error: "Select at least one buyer lead" }, { status: 400 });
    }
    if (!subjectTemplate || !bodyTemplate) {
      return NextResponse.json(
        { error: "Subject line and email body are required" },
        { status: 400 }
      );
    }

    let attachment: { filename: string; content: Buffer; contentType: string } | undefined;
    if (attachmentFile && attachmentFile instanceof File && attachmentFile.size > 0) {
      if (attachmentFile.size > MAX_PDF_BYTES) {
        return NextResponse.json(
          { error: "PDF attachment exceeds 10 MB limit" },
          { status: 400 }
        );
      }
      if (!attachmentFile.name.toLowerCase().endsWith(".pdf")) {
        return NextResponse.json(
          { error: "Only PDF files (.pdf) are supported for Product Presentation attachments" },
          { status: 400 }
        );
      }
      const arrBuf = await attachmentFile.arrayBuffer();
      attachment = {
        filename: attachmentFile.name,
        content: Buffer.from(arrBuf),
        contentType: "application/pdf",
      };
    }

    // Enforce anti-spam daily limit against today's logs
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const sentToday = await prisma.emailLog.count({
      where: {
        sentAt: { gte: startOfDay },
        status: { in: ["Sent", "Simulated"] },
      },
    });
    const remainingQuota = Math.max(0, dailyLimit - sentToday);
    if (remainingQuota === 0) {
      return NextResponse.json(
        {
          error: `Daily sending limit reached (${sentToday}/${dailyLimit} sent today). Increase limit in anti-spam controls or try tomorrow.`,
        },
        { status: 429 }
      );
    }

    const targets = await prisma.buyer.findMany({
      where: { id: { in: buyerIds } },
    });
    const batch = targets.slice(0, remainingQuota);
    const skippedForQuota = Math.max(0, targets.length - batch.length);

    const statusInfo = await getIntegrationStatus();
    const results = [];

    // Cap live per-request wait so API stays responsive even if user sets a high delay
    const effectiveWaitMs = statusInfo.emailConfigured
      ? Math.min(delaySeconds, 10) * 1000
      : 0;

    for (let i = 0; i < batch.length; i++) {
      const buyer = batch[i];
      if (i > 0 && effectiveWaitMs > 0) {
        await new Promise((r) => setTimeout(r, effectiveWaitMs));
      }

      const ctx = {
        companyName: buyer.companyName,
        contactPerson: buyer.contactPerson,
        productCategory: buyer.productCategory,
        city: buyer.city,
        state: buyer.state,
        country: buyer.country,
      };
      const subject = renderTemplate(subjectTemplate, ctx);
      const text = renderTemplate(bodyTemplate, ctx);

      const sendResult = await sendOutreachEmail({
        to: buyer.email,
        subject,
        text,
        attachment,
      });

      const log = await prisma.emailLog.create({
        data: {
          buyerId: buyer.id,
          recipientEmail: buyer.email,
          recipientName: buyer.contactPerson,
          companyName: buyer.companyName,
          subject,
          body: text,
          attachmentName: attachment?.filename || null,
          status: sendResult.status,
          errorMessage: sendResult.error || null,
          campaignName,
        },
      });

      if (sendResult.status === "Sent" || sendResult.status === "Simulated") {
        await prisma.buyer.update({
          where: { id: buyer.id },
          data: {
            outreachStatus: "Email Sent",
            lastFollowUpDate: new Date(),
          },
        });
      }

      results.push({
        buyerId: buyer.id,
        companyName: buyer.companyName,
        recipientEmail: buyer.email,
        status: sendResult.status,
        error: sendResult.error || null,
        logId: log.id,
      });
    }

    const sentCount = results.filter((r) => r.status === "Sent").length;
    const simulatedCount = results.filter((r) => r.status === "Simulated").length;
    const failedCount = results.filter((r) => r.status === "Failed").length;

    return NextResponse.json({
      provider: statusInfo.emailProvider,
      sentCount,
      simulatedCount,
      failedCount,
      skippedForQuota,
      delaySecondsApplied: delaySeconds,
      sentTodayAfter: sentToday + sentCount + simulatedCount,
      dailyLimit,
      results,
    });
  } catch (err) {
    console.error("Outreach send POST error:", err);
    return NextResponse.json({ error: "Campaign send failed" }, { status: 500 });
  }
}
