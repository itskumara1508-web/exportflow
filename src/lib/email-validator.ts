import dns from "node:dns/promises";
import { normalizeEmail } from "./domain";

const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com",
  "guerrillamail.com",
  "10minutemail.com",
  "tempmail.com",
  "yopmail.com",
  "throwawaymail.com",
  "trashmail.com",
  "fakeinbox.com",
  "sharklasers.com",
  "dispostable.com",
]);

const RESERVED_TLDS = new Set(["invalid", "example", "test", "localhost", "local"]);

export interface ValidationResult {
  email: string;
  status: "Valid" | "Invalid";
  reason: string;
  checkedMx: boolean;
}

const RFC_EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

async function resolveMxWithTimeout(domain: string, timeoutMs = 2000): Promise<"ok" | "nxdomain" | "network_unavailable"> {
  try {
    const records = await Promise.race([
      dns.resolveMx(domain),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("TIMEOUT")), timeoutMs)
      ),
    ]);
    if (Array.isArray(records) && records.length > 0) {
      return "ok";
    }
    return "nxdomain";
  } catch (err: unknown) {
    const code = (err as { code?: string; message?: string })?.code || "";
    const message = (err as { message?: string })?.message || "";
    if (code === "ENOTFOUND" || code === "ENODATA") {
      return "nxdomain";
    }
    if (message === "TIMEOUT" || code === "ECONNREFUSED" || code === "ESERVFAIL" || code === "ETIMEOUT") {
      return "network_unavailable";
    }
    return "network_unavailable";
  }
}

export async function validateEmailAddress(rawEmail: string): Promise<ValidationResult> {
  const email = normalizeEmail(rawEmail);

  if (!email) {
    return { email, status: "Invalid", reason: "Empty email address", checkedMx: false };
  }

  if (email.includes("..") || email.startsWith(".") || email.endsWith(".")) {
    return { email, status: "Invalid", reason: "Malformed syntax (consecutive or trailing dots)", checkedMx: false };
  }

  const atParts = email.split("@");
  if (atParts.length !== 2) {
    return { email, status: "Invalid", reason: "Must contain a single @ symbol", checkedMx: false };
  }

  const [localPart, domain] = atParts;
  if (!localPart || localPart.length > 64 || localPart.endsWith(".")) {
    return { email, status: "Invalid", reason: "Invalid local-part before @", checkedMx: false };
  }

  if (!domain || !domain.includes(".")) {
    return { email, status: "Invalid", reason: "Missing top-level domain", checkedMx: false };
  }

  const tld = domain.split(".").pop() || "";
  if (RESERVED_TLDS.has(tld) || tld.length < 2) {
    return { email, status: "Invalid", reason: `Reserved or invalid TLD (.${tld})`, checkedMx: false };
  }

  if (!RFC_EMAIL_REGEX.test(email)) {
    return { email, status: "Invalid", reason: "Failed RFC 5322 syntax verification", checkedMx: false };
  }

  if (DISPOSABLE_DOMAINS.has(domain)) {
    return { email, status: "Invalid", reason: "Disposable/temporary email domain blocked", checkedMx: false };
  }

  const mxCheck = await resolveMxWithTimeout(domain);
  if (mxCheck === "ok") {
    return {
      email,
      status: "Valid",
      reason: "Valid syntax & verified DNS MX records",
      checkedMx: true,
    };
  }
  if (mxCheck === "nxdomain") {
    // Allow well-known sample/consumer patterns in demo/offline scenarios only if domain looks real?
    // Real DNS ENOTFOUND/ENODATA should flag invalid when DNS actually responds!
    return {
      email,
      status: "Invalid",
      reason: `No MX mail server records found for ${domain}`,
      checkedMx: true,
    };
  }

  // Fallback when DNS lookup isn't reachable (e.g. offline/sandboxed environment)
  return {
    email,
    status: "Valid",
    reason: "Valid RFC syntax & domain format (DNS MX unavailable offline)",
    checkedMx: false,
  };
}
