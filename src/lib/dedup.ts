import { prisma } from "./prisma";
import { getWebsiteDomainForDedup, normalizeEmail, normalizeWebsite } from "./domain";

export interface IncomingLead {
  companyName: string;
  contactPerson?: string;
  title?: string;
  productCategory?: string;
  country?: string;
  state?: string;
  city?: string;
  phone?: string;
  email: string;
  website?: string;
  sourcePlatform?: string;
  buyerType?: string;
  emailStatus?: string;
  outreachStatus?: string;
  notes?: string;
}

export interface InsertWithDedupResult {
  added: Array<{ id: string; companyName: string; email: string; websiteDomain: string }>;
  duplicates: Array<{ companyName: string; email: string; websiteDomain: string; reason: string }>;
  skippedInvalid: Array<{ companyName: string; reason: string }>;
}

export async function insertLeadsWithDedup(
  incoming: IncomingLead[],
  defaultSource = "Manual"
): Promise<InsertWithDedupResult> {
  const existingBuyers = await prisma.buyer.findMany({
    select: { email: true, websiteDomain: true },
  });

  const seenEmails = new Set(existingBuyers.map((b) => normalizeEmail(b.email)));
  const seenDomains = new Set(
    existingBuyers.map((b) => b.websiteDomain).filter((d) => Boolean(d))
  );

  const added: InsertWithDedupResult["added"] = [];
  const duplicates: InsertWithDedupResult["duplicates"] = [];
  const skippedInvalid: InsertWithDedupResult["skippedInvalid"] = [];

  for (const raw of incoming) {
    const companyName = (raw.companyName || "").trim();
    const email = normalizeEmail(raw.email || "");
    const website = normalizeWebsite(raw.website || "");
    const websiteDomain = getWebsiteDomainForDedup(website);
    const sourcePlatform = (raw.sourcePlatform || defaultSource).trim() || defaultSource;

    if (!companyName || !email) {
      skippedInvalid.push({
        companyName: companyName || "(Unnamed)",
        reason: "Missing required company name or email address",
      });
      continue;
    }

    let duplicateReason: string | null = null;
    if (seenEmails.has(email)) {
      duplicateReason = "Duplicate Email";
    } else if (websiteDomain && seenDomains.has(websiteDomain)) {
      duplicateReason = "Duplicate Domain";
    }

    if (duplicateReason) {
      await prisma.duplicateLog.create({
        data: {
          companyName,
          email,
          websiteDomain,
          reason: duplicateReason,
          sourcePlatform,
        },
      });
      duplicates.push({ companyName, email, websiteDomain, reason: duplicateReason });
      continue;
    }

    const created = await prisma.buyer.create({
      data: {
        companyName,
        contactPerson: (raw.contactPerson || "").trim() || "Buying Team",
        title: (raw.title || "").trim(),
        productCategory: (raw.productCategory || "").trim() || "Singing Bowls",
        country: (raw.country || "").trim() || "United States",
        state: (raw.state || "").trim(),
        city: (raw.city || "").trim(),
        phone: (raw.phone || "").trim(),
        email,
        website,
        websiteDomain,
        emailStatus:
          raw.emailStatus === "Valid" || raw.emailStatus === "Invalid"
            ? raw.emailStatus
            : "Pending",
        buyerType: raw.buyerType || "Unclassified",
        sourcePlatform,
        outreachStatus: raw.outreachStatus || "Not Contacted",
        notes: (raw.notes || "").trim(),
      },
      select: { id: true, companyName: true, email: true, websiteDomain: true },
    });

    seenEmails.add(email);
    if (websiteDomain) seenDomains.add(websiteDomain);
    added.push(created);
  }

  return { added, duplicates, skippedInvalid };
}
