import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function extractDomain(url: string): string {
  if (!url) return "";
  try {
    const normalized = url.startsWith("http") ? url : `https://${url}`;
    const host = new URL(normalized).hostname.toLowerCase();
    return host.replace(/^www\./, "");
  } catch {
    return url
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .split("/")[0];
  }
}

const sampleBuyers = [
  {
    companyName: "Lotus Sanctuary Sound & Wellness",
    contactPerson: "Elena Ramirez",
    title: "Merchandising Director",
    productCategory: "Singing Bowls",
    country: "United States",
    state: "Texas",
    city: "Houston",
    phone: "+1 (713) 555-0148",
    email: "buying@lotussanctuarytx.com",
    website: "https://www.lotussanctuarytx.com",
    emailStatus: "Valid",
    emailValidationReason: "Valid RFC syntax & reachable domain pattern",
    buyerType: "B2B Buyer",
    aiConfidence: 0.96,
    aiRationale: "Role 'Merchandising Director' at a wellness showroom with commercial domain.",
    sourcePlatform: "Google Maps",
    outreachStatus: "Not Contacted",
    lastFollowUpDate: null,
    notes: "Operates 3 wellness showrooms in Houston and Austin; carries Tibetan singing bowls and meditation cushions.",
  },
  {
    companyName: "Indigo Meridian Home Importers",
    contactPerson: "David Chen",
    title: "VP of Global Sourcing",
    productCategory: "Home Decor",
    country: "United States",
    state: "California",
    city: "Los Angeles",
    phone: "+1 (310) 555-0192",
    email: "d.chen@indigomeridian.com",
    website: "https://www.indigomeridian.com",
    emailStatus: "Valid",
    emailValidationReason: "Valid RFC syntax & reachable domain pattern",
    buyerType: "Wholesaler",
    aiConfidence: 0.98,
    aiRationale: "Direct importer title ('VP of Global Sourcing') buying artisanal decor wholesale.",
    sourcePlatform: "LinkedIn",
    outreachStatus: "Replied",
    lastFollowUpDate: new Date("2026-12-18T15:30:00Z"),
    notes: "Requested 2027 brass tabletop & bell catalog FOB Mundra; MOQ 200 units per SKU.",
  },
  {
    companyName: "Desert Aura Living Showroom",
    contactPerson: "Hannah Brooks",
    title: "Owner & Head Buyer",
    productCategory: "Singing Bowls",
    country: "United States",
    state: "Arizona",
    city: "Sedona",
    phone: "+1 (928) 555-0124",
    email: "hannah@desertauraliving.com",
    website: "https://www.desertauraliving.com",
    emailStatus: "Valid",
    emailValidationReason: "Valid RFC syntax & reachable domain pattern",
    buyerType: "Retailer",
    aiConfidence: 0.91,
    aiRationale: "Brick-and-mortar retail showroom owner sourcing curated sound healing pieces.",
    sourcePlatform: "Google Maps",
    outreachStatus: "Email Sent",
    lastFollowUpDate: new Date("2026-12-20T10:15:00Z"),
    notes: "Flagship gallery near Uptown Sedona; strong seasonal Q1/Q4 orders.",
  },
  {
    companyName: "Banyan & Loom Wholesale Collective",
    contactPerson: "Marcus Bennett",
    title: "Procurement Manager",
    productCategory: "Home Decor",
    country: "United States",
    state: "New York",
    city: "Brooklyn",
    phone: "+1 (718) 555-0167",
    email: "procurement@banyanloom.com",
    website: "https://www.banyanloom.com",
    emailStatus: "Valid",
    emailValidationReason: "Valid RFC syntax & reachable domain pattern",
    buyerType: "B2B Buyer",
    aiConfidence: 0.95,
    aiRationale: "Dedicated procurement mailbox at a multi-brand home decor wholesale collective.",
    sourcePlatform: "Business Directories",
    outreachStatus: "Qualified",
    lastFollowUpDate: new Date("2026-12-21T14:00:00Z"),
    notes: "Interested in private-label brass incense holders and hand-hammered bowls.",
  },
  {
    companyName: "Cascadia Sound Bath Studio",
    contactPerson: "Priya Nair",
    title: "Studio Founder",
    productCategory: "Singing Bowls",
    country: "United States",
    state: "Washington",
    city: "Seattle",
    phone: "+1 (206) 555-0183",
    email: "partnerships@cascadiasound.co",
    website: "https://www.cascadiasound.co",
    emailStatus: "Valid",
    emailValidationReason: "Valid RFC syntax & reachable domain pattern",
    buyerType: "B2B Buyer",
    aiConfidence: 0.89,
    aiRationale: "Sound bath studio purchasing commercial sets for workshops and retail corner.",
    sourcePlatform: "Company Websites",
    outreachStatus: "Not Contacted",
    lastFollowUpDate: null,
    notes: "Hosts weekly sound bath certifications; buys matched 7-chakra bowl sets.",
  },
  {
    companyName: "Blue Ridge Artisan Emporium",
    contactPerson: "Sarah Jenkins",
    title: "Category Buyer",
    productCategory: "Handicrafts & Brass",
    country: "United States",
    state: "North Carolina",
    city: "Asheville",
    phone: "+1 (828) 555-0131",
    email: "s.jenkins@blueridgeemporium.com",
    website: "https://www.blueridgeemporium.com",
    emailStatus: "Pending",
    emailValidationReason: "",
    buyerType: "Unclassified",
    aiConfidence: null,
    aiRationale: "",
    sourcePlatform: "Business Directories",
    outreachStatus: "Not Contacted",
    lastFollowUpDate: null,
    notes: "Listed on regional fair-trade gift directory; stocks brass statues and decor.",
  },
  {
    companyName: "Saffron Coast Interiors",
    contactPerson: "Claire Morales",
    title: "Principal Designer",
    productCategory: "Home Decor",
    country: "United States",
    state: "Colorado",
    city: "Denver",
    phone: "+1 (303) 555-0174",
    email: "claire@saffroncoastinteriors.com",
    website: "https://www.saffroncoastinteriors.com",
    emailStatus: "Valid",
    emailValidationReason: "Valid RFC syntax & reachable domain pattern",
    buyerType: "B2B Buyer",
    aiConfidence: 0.92,
    aiRationale: "Interior design studio procuring custom decor accents for hospitality clients.",
    sourcePlatform: "LinkedIn",
    outreachStatus: "Not Contacted",
    lastFollowUpDate: null,
    notes: "Specializes in boutique hotels and spa retreats across Colorado.",
  },
  {
    companyName: "Windy City Karma & Gifts",
    contactPerson: "Trevor Walsh",
    title: "Store Manager",
    productCategory: "Singing Bowls",
    country: "United States",
    state: "Illinois",
    city: "Chicago",
    phone: "+1 (312) 555-0155",
    email: "orders@windycitykarma.com",
    website: "https://www.windycitykarma.com",
    emailStatus: "Pending",
    emailValidationReason: "",
    buyerType: "Retailer",
    aiConfidence: 0.87,
    aiRationale: "Independent gift store ordering directly for retail shelves.",
    sourcePlatform: "Google Maps",
    outreachStatus: "Cold Called",
    lastFollowUpDate: new Date("2026-12-16T16:45:00Z"),
    notes: "Spoke briefly with manager; asked for wholesale PDF line sheet by email.",
  },
  {
    companyName: "Bayou Zen Marketplace",
    contactPerson: "Jordan Ellis",
    title: "Buyer",
    productCategory: "Home Decor",
    country: "United States",
    state: "Texas",
    city: "Austin",
    phone: "+1 (512) 555-0119",
    email: "bad-address@nonexistent-bayou-zen..invalid",
    website: "https://www.bayouzenmarket.com",
    emailStatus: "Invalid",
    emailValidationReason: "Malformed domain (consecutive dots / reserved TLD)",
    buyerType: "Unclassified",
    aiConfidence: null,
    aiRationale: "",
    sourcePlatform: "Company Websites",
    outreachStatus: "Not Contacted",
    lastFollowUpDate: null,
    notes: "Email scraped from outdated footer; needs phone lookup for updated address.",
  },
  {
    companyName: "Michael's Personal Meditation Corner",
    contactPerson: "Michael Foster",
    title: "Individual Collector",
    productCategory: "Singing Bowls",
    country: "United States",
    state: "Florida",
    city: "Miami",
    phone: "+1 (305) 555-0199",
    email: "mfoster.zen88@gmail.com",
    website: "",
    emailStatus: "Valid",
    emailValidationReason: "Valid RFC syntax & active consumer mail host",
    buyerType: "Individual",
    aiConfidence: 0.94,
    aiRationale: "Personal email domain with no business website and 'Individual Collector' title.",
    sourcePlatform: "Company Websites",
    outreachStatus: "Not Contacted",
    lastFollowUpDate: null,
    notes: "Excluded from wholesale B2B campaigns; single-piece inquiry only.",
  },
];

async function main() {
  console.log("Seeding ExportFlow database...");

  const buyerMap = new Map<string, string>();

  for (const data of sampleBuyers) {
    const email = data.email.toLowerCase();
    const domain = extractDomain(data.website);
    const buyer = await prisma.buyer.upsert({
      where: { email },
      update: {},
      create: {
        ...data,
        email,
        websiteDomain: domain,
      },
    });
    buyerMap.set(email, buyer.id);
  }

  const existingLogs = await prisma.emailLog.count();
  if (existingLogs === 0) {
    await prisma.emailLog.createMany({
      data: [
        {
          buyerId: buyerMap.get("d.chen@indigomeridian.com") ?? null,
          recipientEmail: "d.chen@indigomeridian.com",
          recipientName: "David Chen",
          companyName: "Indigo Meridian Home Importers",
          subject: "Handcrafted Indian Brass & Home Decor — 2027 Export Catalog for Indigo Meridian",
          body: "Hi David Chen,\n\nWe noticed Indigo Meridian Home Importers curates artisanal Home Decor across California. We are a direct manufacturer & exporter from India offering wholesale FOB pricing and custom packaging.\n\nPlease find our Product Presentation PDF attached.\n\nWarm regards,\nExportFlow Trade Desk",
          attachmentName: "Indian-Home-Decor-Catalog-2027.pdf",
          status: "Sent",
          campaignName: "US Q1 Decor Outreach",
          sentAt: new Date("2026-12-17T11:00:00Z"),
        },
        {
          buyerId: buyerMap.get("hannah@desertauraliving.com") ?? null,
          recipientEmail: "hannah@desertauraliving.com",
          recipientName: "Hannah Brooks",
          companyName: "Desert Aura Living Showroom",
          subject: "Direct-from-India Hand-Hammered Singing Bowls for Desert Aura Living",
          body: "Hi Hannah Brooks,\n\nSharing our latest collection of ethically handcrafted Singing Bowls tailored for US wellness showrooms like Desert Aura Living Showroom.\n\nPresentation PDF attached with tiered wholesale pricing.\n\nBest,\nExportFlow Trade Desk",
          attachmentName: "Singing-Bowls-Lookbook-2027.pdf",
          status: "Sent",
          campaignName: "US Wellness Showrooms",
          sentAt: new Date("2026-12-20T10:15:00Z"),
        },
        {
          buyerId: buyerMap.get("procurement@banyanloom.com") ?? null,
          recipientEmail: "procurement@banyanloom.com",
          recipientName: "Marcus Bennett",
          companyName: "Banyan & Loom Wholesale Collective",
          subject: "Private-Label Home Decor Partnership — Banyan & Loom Wholesale Collective",
          body: "Hi Marcus Bennett,\n\nThank you for connecting. Attached is our export line sheet featuring hand-cast brass accents and home decor made in Moradabad, India.\n\nRegards,\nExportFlow Trade Desk",
          attachmentName: "Indian-Home-Decor-Catalog-2027.pdf",
          status: "Sent",
          campaignName: "US Q1 Decor Outreach",
          sentAt: new Date("2026-12-21T09:40:00Z"),
        },
      ],
    });
  }

  const existingDupes = await prisma.duplicateLog.count();
  if (existingDupes === 0) {
    await prisma.duplicateLog.createMany({
      data: [
        {
          companyName: "Lotus Sanctuary Sound & Wellness (TX Branch)",
          email: "buying@lotussanctuarytx.com",
          websiteDomain: "lotussanctuarytx.com",
          reason: "Duplicate Email",
          sourcePlatform: "Business Directories",
          blockedAt: new Date("2026-12-19T14:22:00Z"),
        },
        {
          companyName: "Indigo Meridian West",
          email: "sales@indigomeridian.com",
          websiteDomain: "indigomeridian.com",
          reason: "Duplicate Domain",
          sourcePlatform: "Google Maps",
          blockedAt: new Date("2026-12-21T08:10:00Z"),
        },
      ],
    });
  }

  const existingRuns = await prisma.discoveryRun.count();
  if (existingRuns === 0) {
    await prisma.discoveryRun.createMany({
      data: [
        {
          productKeyword: "singing bowls",
          country: "United States",
          state: "Texas",
          city: "Houston",
          source: "Google Maps",
          foundCount: 4,
          addedCount: 3,
          duplicateCount: 1,
          mode: "simulated",
          createdAt: new Date("2026-12-19T14:22:00Z"),
        },
        {
          productKeyword: "home decor",
          country: "United States",
          state: "California",
          city: "Los Angeles",
          source: "LinkedIn",
          foundCount: 3,
          addedCount: 2,
          duplicateCount: 1,
          mode: "simulated",
          createdAt: new Date("2026-12-21T08:10:00Z"),
        },
      ],
    });
  }

  const defaultSettings = [
    { key: "DAILY_SEND_LIMIT", value: "25" },
    { key: "SEND_DELAY_SECONDS", value: "5" },
    { key: "DEFAULT_PRODUCT_KEYWORD", value: "singing bowls" },
    { key: "DEFAULT_COUNTRY", value: "United States" },
    { key: "COMPANY_NAME", value: "ExportFlow Trade Desk" },
    { key: "SENDER_NAME", value: "Ankit Sheoran" },
    { key: "REPLY_TO_EMAIL", value: "" },
    { key: "GEMINI_MODEL", value: "gemini-2.5-flash" },
    { key: "SMTP_PORT", value: "587" },
  ];

  for (const s of defaultSettings) {
    await prisma.appSetting.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    });
  }

  const buyerCount = await prisma.buyer.count();
  console.log(`Seed complete. Total buyers in DB: ${buyerCount}`);
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
