import nodemailer from "nodemailer";
import { getConfigValue } from "./config";

export interface TemplateContext {
  companyName: string;
  contactPerson: string;
  productCategory: string;
  city?: string;
  state?: string;
  country?: string;
}

export function renderTemplate(template: string, ctx: TemplateContext): string {
  return template
    .replace(/\{\{\s*Company_Name\s*\}\}/gi, ctx.companyName || "there")
    .replace(/\{\{\s*Contact_Person\s*\}\}/gi, ctx.contactPerson || "Team")
    .replace(/\{\{\s*Product_Category\s*\}\}/gi, ctx.productCategory || "our collection")
    .replace(/\{\{\s*City\s*\}\}/gi, ctx.city || "")
    .replace(/\{\{\s*State\s*\}\}/gi, ctx.state || "")
    .replace(/\{\{\s*Country\s*\}\}/gi, ctx.country || "");
}

export interface SendMailInput {
  to: string;
  subject: string;
  text: string;
  attachment?: {
    filename: string;
    content: Buffer;
    contentType: string;
  };
}

export interface SendMailResult {
  status: "Sent" | "Simulated" | "Failed";
  messageId?: string;
  error?: string;
}

export async function sendOutreachEmail(input: SendMailInput): Promise<SendMailResult> {
  const [gmailUser, gmailPass, smtpHost, smtpPort, smtpUser, smtpPass, fromName, replyTo] =
    await Promise.all([
      getConfigValue("GMAIL_USER"),
      getConfigValue("GMAIL_APP_PASSWORD"),
      getConfigValue("SMTP_HOST"),
      getConfigValue("SMTP_PORT"),
      getConfigValue("SMTP_USER"),
      getConfigValue("SMTP_PASS"),
      getConfigValue("SMTP_FROM_NAME"),
      getConfigValue("REPLY_TO_EMAIL"),
    ]);

  const useGmail = Boolean(gmailUser && gmailPass);
  const useSmtp = Boolean(smtpHost && smtpUser && smtpPass);

  if (!useGmail && !useSmtp) {
    return {
      status: "Simulated",
      messageId: `sim-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    };
  }

  try {
    const transporter = useGmail
      ? nodemailer.createTransport({
          service: "gmail",
          auth: { user: gmailUser, pass: gmailPass },
        })
      : nodemailer.createTransport({
          host: smtpHost,
          port: Number(smtpPort) || 587,
          secure: Number(smtpPort) === 465,
          auth: { user: smtpUser, pass: smtpPass },
        });

    const senderEmail = useGmail ? gmailUser : smtpUser;
    const displayFrom = fromName ? `"${fromName.replace(/"/g, "")}" <${senderEmail}>` : senderEmail;

    const info = await transporter.sendMail({
      from: displayFrom,
      to: input.to,
      replyTo: replyTo || senderEmail,
      subject: input.subject,
      text: input.text,
      attachments: input.attachment ? [input.attachment] : [],
    });

    return {
      status: "Sent",
      messageId: info.messageId,
    };
  } catch (err: unknown) {
    return {
      status: "Failed",
      error: err instanceof Error ? err.message : "Failed to send via SMTP",
    };
  }
}
