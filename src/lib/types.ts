export const EMAIL_STATUSES = ["Valid", "Invalid", "Pending"] as const;
export type EmailStatus = (typeof EMAIL_STATUSES)[number];

export const BUYER_TYPES = [
  "B2B Buyer",
  "Wholesaler",
  "Retailer",
  "Individual",
  "Unclassified",
] as const;
export type BuyerType = (typeof BUYER_TYPES)[number];

export const SOURCE_PLATFORMS = [
  "Google Maps",
  "LinkedIn",
  "Business Directories",
  "Company Websites",
  "CSV Import",
  "Manual",
] as const;
export type SourcePlatform = (typeof SOURCE_PLATFORMS)[number];

export const OUTREACH_STATUSES = [
  "Not Contacted",
  "Email Sent",
  "Cold Called",
  "Replied",
  "Qualified",
] as const;
export type OutreachStatus = (typeof OUTREACH_STATUSES)[number];

export interface BuyerDTO {
  id: string;
  companyName: string;
  contactPerson: string;
  title: string;
  productCategory: string;
  country: string;
  state: string;
  city: string;
  phone: string;
  email: string;
  website: string;
  websiteDomain: string;
  emailStatus: string;
  emailValidationReason: string;
  buyerType: string;
  aiConfidence: number | null;
  aiRationale: string;
  sourcePlatform: string;
  outreachStatus: string;
  lastFollowUpDate: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface EmailLogDTO {
  id: string;
  buyerId: string | null;
  recipientEmail: string;
  recipientName: string;
  companyName: string;
  subject: string;
  body: string;
  attachmentName: string | null;
  status: string;
  errorMessage: string | null;
  campaignName: string;
  sentAt: string;
}

export interface DashboardData {
  kpis: {
    totalLeads: number;
    validEmails: number;
    b2bQualified: number;
    duplicatesBlocked: number;
    emailsSent: number;
    responseRate: number;
    repliedOrQualified: number;
    pendingValidation: number;
  };
  charts: {
    bySource: Array<{ name: string; count: number }>;
    byLocation: Array<{ name: string; count: number }>;
    byOutreach: Array<{ name: string; count: number }>;
  };
  recentActivity: Array<{
    id: string;
    type: "email" | "duplicate" | "discovery";
    title: string;
    subtitle: string;
    status: string;
    timestamp: string;
  }>;
  recentEmails: EmailLogDTO[];
  integrations: {
    geminiConfigured: boolean;
    emailConfigured: boolean;
    mapsConfigured: boolean;
  };
}
