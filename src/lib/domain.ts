export const CONSUMER_EMAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "yahoo.co.in",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "icloud.com",
  "me.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
  "mail.com",
  "zoho.com",
]);

export function normalizeEmail(raw: string): string {
  return (raw || "").trim().toLowerCase();
}

export function extractDomain(rawUrlOrEmail: string): string {
  const value = (rawUrlOrEmail || "").trim().toLowerCase();
  if (!value) return "";

  if (value.includes("@") && !value.includes("://")) {
    const parts = value.split("@");
    return (parts[1] || "").replace(/^www\./, "").trim();
  }

  try {
    const withProtocol = /^https?:\/\//i.test(value) ? value : `https://${value}`;
    const parsed = new URL(withProtocol);
    return parsed.hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return value
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .split(/[/?#]/)[0]
      .trim();
  }
}

export function normalizeWebsite(raw: string): string {
  const value = (raw || "").trim();
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  return `https://${value}`;
}

export function isConsumerDomain(domain: string): boolean {
  return CONSUMER_EMAIL_DOMAINS.has((domain || "").toLowerCase());
}

export function getWebsiteDomainForDedup(website: string): string {
  const domain = extractDomain(website);
  if (!domain || isConsumerDomain(domain)) return "";
  // Ignore generic social media profiles as unique company domains
  const genericHosts = [
    "linkedin.com",
    "facebook.com",
    "instagram.com",
    "x.com",
    "twitter.com",
    "yelp.com",
    "google.com",
  ];
  if (genericHosts.some((h) => domain === h || domain.endsWith(`.${h}`))) {
    return "";
  }
  return domain;
}
