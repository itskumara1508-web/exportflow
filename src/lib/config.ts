import { prisma } from "./prisma";

export const SECRET_SETTING_KEYS = [
  "GEMINI_API_KEY",
  "GOOGLE_MAPS_API_KEY",
  "GMAIL_APP_PASSWORD",
  "SMTP_PASS",
] as const;

export const SETTING_KEYS = [
  "GEMINI_API_KEY",
  "GEMINI_MODEL",
  "GOOGLE_MAPS_API_KEY",
  "GMAIL_USER",
  "GMAIL_APP_PASSWORD",
  "SMTP_HOST",
  "SMTP_PORT",
  "SMTP_USER",
  "SMTP_PASS",
  "SMTP_FROM_NAME",
  "DAILY_SEND_LIMIT",
  "SEND_DELAY_SECONDS",
  "DEFAULT_PRODUCT_KEYWORD",
  "DEFAULT_COUNTRY",
  "COMPANY_NAME",
  "SENDER_NAME",
  "REPLY_TO_EMAIL",
] as const;

export type SettingKey = (typeof SETTING_KEYS)[number];

export function isSecretKey(key: string): boolean {
  return (SECRET_SETTING_KEYS as readonly string[]).includes(key);
}

export function maskSecret(value: string): string {
  if (!value) return "";
  if (value.length <= 6) return "••••••";
  return `${"•".repeat(Math.min(10, value.length - 4))}${value.slice(-4)}`;
}

export async function getConfigValue(key: SettingKey): Promise<string> {
  const envVal = process.env[key];
  if (envVal && envVal.trim().length > 0) {
    return envVal.trim();
  }
  const row = await prisma.appSetting.findUnique({ where: { key } });
  return row?.value?.trim() || "";
}

export async function getIntegrationStatus() {
  const [geminiKey, gmailUser, gmailPass, smtpHost, smtpUser, smtpPass, mapsKey] =
    await Promise.all([
      getConfigValue("GEMINI_API_KEY"),
      getConfigValue("GMAIL_USER"),
      getConfigValue("GMAIL_APP_PASSWORD"),
      getConfigValue("SMTP_HOST"),
      getConfigValue("SMTP_USER"),
      getConfigValue("SMTP_PASS"),
      getConfigValue("GOOGLE_MAPS_API_KEY"),
    ]);

  const gmailReady = Boolean(gmailUser && gmailPass);
  const smtpReady = Boolean(smtpHost && smtpUser && smtpPass);

  return {
    geminiConfigured: Boolean(geminiKey),
    emailConfigured: gmailReady || smtpReady,
    emailProvider: gmailReady ? "Gmail SMTP" : smtpReady ? "Custom SMTP" : "Simulated (Dry Run)",
    mapsConfigured: Boolean(mapsKey),
  };
}

export async function getAllSettingsForUI() {
  const rows = await prisma.appSetting.findMany();
  const dbMap = new Map(rows.map((r) => [r.key, r.value]));

  const items: Record<
    string,
    {
      value: string;
      configured: boolean;
      source: "env" | "local" | "unset";
      isSecret: boolean;
    }
  > = {};

  for (const key of SETTING_KEYS) {
    const envVal = process.env[key]?.trim() || "";
    const dbVal = dbMap.get(key)?.trim() || "";
    const activeVal = envVal || dbVal;
    const secret = isSecretKey(key);

    items[key] = {
      value: secret ? maskSecret(activeVal) : activeVal,
      configured: Boolean(activeVal),
      source: envVal ? "env" : dbVal ? "local" : "unset",
      isSecret: secret,
    };
  }

  return items;
}
