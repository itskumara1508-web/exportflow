"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Send,
  Paperclip,
  FileText,
  X,
  ShieldCheck,
  Clock,
  Eye,
  Edit3,
  Loader2,
  CheckCircle2,
  Users,
  Sparkles,
  Mail,
} from "lucide-react";
import type { BuyerDTO, EmailLogDTO } from "@/lib/types";
import { ActivityStatusBadge, BuyerTypeBadge, EmailStatusBadge } from "./Badges";
import { ToastBanner, type ToastMessage } from "./Toast";

const DEFAULT_SUBJECT =
  "Direct-from-India Handcrafted {{Product_Category}} — Wholesale Catalog for {{Company_Name}}";

const DEFAULT_BODY = `Hi {{Contact_Person}},

I came across {{Company_Name}} and admired your curated selection of {{Product_Category}}.

We are an Indian manufacturer and B2B exporter specializing in ethically crafted singing bowls, brass accents, and artisanal home decor. We supply US showrooms, wellness studios, and home decor importers with:

• Factory-direct wholesale pricing (FOB / DDP options)
• Low MOQs and private-label packaging support
• Consistent artisan quality and fast air/sea dispatch

I have attached our latest Product Presentation PDF for your review. Would you be open to a brief call or sample kit quote next week?

Warm regards,
ExportFlow Trade Desk`;

const PLACEHOLDERS = [
  "{{Company_Name}}",
  "{{Contact_Person}}",
  "{{Product_Category}}",
  "{{City}}",
  "{{State}}",
];

function previewTemplate(template: string, buyer?: BuyerDTO): string {
  if (!buyer) return template;
  return template
    .replace(/\{\{\s*Company_Name\s*\}\}/gi, buyer.companyName)
    .replace(/\{\{\s*Contact_Person\s*\}\}/gi, buyer.contactPerson)
    .replace(/\{\{\s*Product_Category\s*\}\}/gi, buyer.productCategory)
    .replace(/\{\{\s*City\s*\}\}/gi, buyer.city)
    .replace(/\{\{\s*State\s*\}\}/gi, buyer.state);
}

export function OutreachClient() {
  const [buyers, setBuyers] = useState<BuyerDTO[]>([]);
  const [logs, setLogs] = useState<EmailLogDTO[]>([]);
  const [sentToday, setSentToday] = useState(0);
  const [emailConfigured, setEmailConfigured] = useState(false);
  const [emailProvider, setEmailProvider] = useState("Simulated (Dry Run)");
  const [loading, setLoading] = useState(true);

  const [includeWholesalersRetailers, setIncludeWholesalersRetailers] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [campaignName, setCampaignName] = useState("US Q1 Singing Bowls & Decor Outreach");
  const [subject, setSubject] = useState(DEFAULT_SUBJECT);
  const [body, setBody] = useState(DEFAULT_BODY);
  const [previewMode, setPreviewMode] = useState(false);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [dailyLimit, setDailyLimit] = useState(25);
  const [delaySeconds, setDelaySeconds] = useState(5);
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const pdfInputRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  function showToast(kind: ToastMessage["kind"], text: string) {
    setToast({ id: Date.now(), kind, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 6000);
  }

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [buyersRes, logsRes] = await Promise.all([
        fetch("/api/buyers", { cache: "no-store" }),
        fetch("/api/outreach/logs", { cache: "no-store" }),
      ]);
      if (buyersRes.ok) {
        const bData = await buyersRes.json();
        setBuyers(bData.buyers || []);
      }
      if (logsRes.ok) {
        const lData = await logsRes.json();
        setLogs(lData.logs || []);
        setSentToday(lData.sentToday || 0);
        setDailyLimit(lData.defaultDailyLimit || 25);
        setDelaySeconds(lData.defaultDelaySeconds ?? 5);
        setEmailConfigured(Boolean(lData.integrations?.emailConfigured));
        setEmailProvider(lData.integrations?.emailProvider || "Simulated (Dry Run)");
      }
    } catch {
      showToast("error", "Failed to load outreach data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/buyers", { cache: "no-store" }),
      fetch("/api/outreach/logs", { cache: "no-store" }),
    ])
      .then(async ([buyersRes, logsRes]) => {
        if (!active) return;
        if (buyersRes.ok) {
          const bData = await buyersRes.json();
          if (active) setBuyers(bData.buyers || []);
        }
        if (logsRes.ok) {
          const lData = await logsRes.json();
          if (active) {
            setLogs(lData.logs || []);
            setSentToday(lData.sentToday || 0);
            setDailyLimit(lData.defaultDailyLimit || 25);
            setDelaySeconds(lData.defaultDelaySeconds ?? 5);
            setEmailConfigured(Boolean(lData.integrations?.emailConfigured));
            setEmailProvider(lData.integrations?.emailProvider || "Simulated (Dry Run)");
          }
        }
      })
      .catch(() => {
        if (active) showToast("error", "Failed to load outreach data.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const eligibleBuyers = useMemo(() => {
    return buyers.filter((b) => {
      const validEmail = b.emailStatus === "Valid";
      const notContacted = b.outreachStatus === "Not Contacted";
      const allowedType = includeWholesalersRetailers
        ? ["B2B Buyer", "Wholesaler", "Retailer"].includes(b.buyerType)
        : b.buyerType === "B2B Buyer";
      return validEmail && notContacted && allowedType;
    });
  }, [buyers, includeWholesalersRetailers]);

  const activeSelectedIds = useMemo(() => {
    const validIds = new Set(eligibleBuyers.map((b) => b.id));
    const next = new Set<string>();
    for (const id of selectedIds) {
      if (validIds.has(id)) next.add(id);
    }
    return next;
  }, [eligibleBuyers, selectedIds]);

  const previewBuyer = useMemo(() => {
    const firstSelected = eligibleBuyers.find((b) => activeSelectedIds.has(b.id));
    return firstSelected ?? eligibleBuyers[0];
  }, [eligibleBuyers, activeSelectedIds]);

  function toggleBuyer(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAllEligible() {
    if (activeSelectedIds.size === eligibleBuyers.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(eligibleBuyers.map((b) => b.id)));
  }

  function insertPlaceholder(token: string) {
    if (bodyRef.current && !previewMode) {
      const el = bodyRef.current;
      const start = el.selectionStart ?? body.length;
      const end = el.selectionEnd ?? body.length;
      const updated = body.slice(0, start) + token + body.slice(end);
      setBody(updated);
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start + token.length, start + token.length);
      });
    } else {
      setBody((prev) => `${prev} ${token}`);
    }
  }

  function handlePdfChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      showToast("error", "Please select a valid PDF file (.pdf).");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast("error", "PDF file must be smaller than 10 MB.");
      return;
    }
    setPdfFile(file);
  }

  async function handleSendCampaign(e: React.FormEvent) {
    e.preventDefault();
    if (activeSelectedIds.size === 0) {
      showToast("error", "Select at least one eligible buyer lead to send.");
      return;
    }
    setSending(true);
    try {
      const fd = new FormData();
      fd.append("buyerIds", JSON.stringify(Array.from(activeSelectedIds)));
      fd.append("campaignName", campaignName);
      fd.append("subject", subject);
      fd.append("body", body);
      fd.append("dailyLimit", String(dailyLimit));
      fd.append("delaySeconds", String(delaySeconds));
      if (pdfFile) fd.append("attachment", pdfFile);

      const res = await fetch("/api/outreach/send", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send campaign");

      const parts: string[] = [];
      if (data.sentCount > 0) parts.push(`${data.sentCount} sent live`);
      if (data.simulatedCount > 0) parts.push(`${data.simulatedCount} logged (simulated)`);
      if (data.failedCount > 0) parts.push(`${data.failedCount} failed`);
      if (data.skippedForQuota > 0) parts.push(`${data.skippedForQuota} deferred by daily limit`);

      showToast("success", `Campaign completed: ${parts.join(", ")}.`);
      setSelectedIds(new Set());
      await loadData();
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Could not send campaign");
    } finally {
      setSending(false);
    }
  }

  const quotaPct = Math.min(100, Math.round((sentToday / Math.max(1, dailyLimit)) * 100));

  return (
    <div className="space-y-7">
      {/* Mode Notice */}
      <div className="glass-card rounded-full px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs">
          <Mail
            className={`w-4 h-4 ${emailConfigured ? "text-[#184857]" : "text-[#4484B5]"}`}
            aria-hidden="true"
          />
          <span className="font-semibold text-[#0A070B]">Mail Transport: {emailProvider}</span>
          {!emailConfigured && (
            <span className="text-[#0A070B]">
              — Campaigns are logged cleanly in SQLite without external dispatch.
            </span>
          )}
        </div>
        <Link
          href="/settings"
          className="text-xs font-semibold text-[#0A070B] underline underline-offset-2 whitespace-nowrap"
        >
          Configure Gmail / SMTP →
        </Link>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Recipient Selection */}
        <section className="xl:col-span-5 glass-card rounded-[28px] overflow-hidden">
          <div className="px-6 py-5 border-b border-black/[0.07] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-editorial text-2xl font-medium text-[#0A070B] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#0A070B]" aria-hidden="true" />
                Eligible Buyers ({eligibleBuyers.length})
              </h2>
              <button
                type="button"
                onClick={selectAllEligible}
                className="text-xs font-semibold text-[#0A070B] underline underline-offset-2 cursor-pointer"
              >
                {activeSelectedIds.size === eligibleBuyers.length && eligibleBuyers.length > 0
                  ? "Deselect all"
                  : "Select all"}
              </button>
            </div>
            <p className="text-xs text-[#0A070B]">
              Filtered to <strong>Valid</strong> email + <strong>Not Contacted</strong> leads.
            </p>
            <label className="inline-flex items-center gap-2 text-xs text-[#0A070B] cursor-pointer">
              <input
                type="checkbox"
                checked={includeWholesalersRetailers}
                onChange={(e) => setIncludeWholesalersRetailers(e.target.checked)}
                className="rounded accent-[#0A070B] w-3.5 h-3.5"
              />
              Also include Wholesalers &amp; Retailers
            </label>
          </div>

          <div className="divide-y divide-black/[0.05] max-h-[520px] overflow-y-auto">
            {loading ? (
              <div className="p-6 text-center text-xs text-[#0A070B]">Loading eligible leads...</div>
            ) : eligibleBuyers.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <p className="text-sm font-medium text-[#0A070B]">No uncontacted eligible leads</p>
                <p className="text-xs text-[#0A070B]">
                  Run <Link href="/discover" className="text-[#0A070B] underline">Buyer Discovery</Link>, then validate &amp; classify in <Link href="/buyers" className="text-[#0A070B] underline">Buyer Database</Link>.
                </p>
              </div>
            ) : (
              eligibleBuyers.map((buyer) => {
                const checked = activeSelectedIds.has(buyer.id);
                return (
                  <label
                    key={buyer.id}
                    className={`flex items-start gap-3 px-6 py-4 cursor-pointer transition-colors ${
                      checked ? "bg-[#F4F7F7]" : "hover:bg-white/40"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleBuyer(buyer.id)}
                      className="mt-1 rounded accent-[#0A070B] w-4 h-4 shrink-0 cursor-pointer"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-sm text-[#0A070B] truncate">
                        {buyer.companyName}
                      </div>
                      <div className="text-xs text-[#0A070B] truncate">
                        {buyer.contactPerson} · {buyer.title || "Buyer"}
                      </div>
                      <div className="text-[11px] font-mono text-[#0A070B] truncate mt-0.5">
                        {buyer.email}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        <EmailStatusBadge status={buyer.emailStatus} />
                        <BuyerTypeBadge type={buyer.buyerType} />
                        <span className="glass-pill rounded-full px-2 py-0.5 text-[10px] font-medium text-[#0A070B]">
                          {buyer.productCategory}
                        </span>
                      </div>
                    </div>
                  </label>
                );
              })
            )}
          </div>
        </section>

        {/* Campaign Composer */}
        <form
          onSubmit={handleSendCampaign}
          className="xl:col-span-7 glass-card rounded-[28px] p-6 sm:p-7 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-editorial text-2xl font-medium text-[#0A070B]">
              Campaign Composer
            </h2>
            <div className="inline-flex rounded-full bg-black/[0.05] p-1">
              <button
                type="button"
                onClick={() => setPreviewMode(false)}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium cursor-pointer ${
                  !previewMode ? "bg-[#F4F7F7] text-[#0A070B] ring-1 ring-[#0A070B]/25 shadow-xs" : "text-[#0A070B]"
                }`}
              >
                <Edit3 className="w-3 h-3" aria-hidden="true" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode(true)}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium cursor-pointer ${
                  previewMode ? "bg-[#F4F7F7] text-[#0A070B] ring-1 ring-[#0A070B]/25 shadow-xs" : "text-[#0A070B]"
                }`}
              >
                <Eye className="w-3 h-3" aria-hidden="true" />
                Preview
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="campaignName" className="block text-[11px] uppercase tracking-[0.1em] font-semibold text-[#0A070B] mb-1.5">
              Campaign Name
            </label>
            <input
              id="campaignName"
              value={campaignName}
              onChange={(e) => setCampaignName(e.target.value)}
              className="w-full rounded-2xl border border-black/15 bg-[#F4F7F7] px-4 py-2.5 text-sm text-[#0A070B]"
            />
          </div>

          <div>
            <label htmlFor="subject" className="block text-[11px] uppercase tracking-[0.1em] font-semibold text-[#0A070B] mb-1.5">
              Subject Line
            </label>
            {previewMode ? (
              <div className="rounded-2xl border border-black/10 bg-[#F4F7F7] px-4 py-2.5 text-sm font-medium text-[#0A070B]">
                {previewTemplate(subject, previewBuyer)}
              </div>
            ) : (
              <input
                id="subject"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-2xl border border-black/15 bg-[#F4F7F7] px-4 py-2.5 text-sm text-[#0A070B]"
              />
            )}
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label htmlFor="email-body" className="text-[11px] uppercase tracking-[0.1em] font-semibold text-[#0A070B]">
                Email Body
              </label>
              <div className="flex flex-wrap items-center gap-1">
                {PLACEHOLDERS.map((token) => (
                  <button
                    key={token}
                    type="button"
                    onClick={() => insertPlaceholder(token)}
                    className="glass-pill rounded-full hover:bg-[#0A070B] hover:text-[#F4F7F7] px-2.5 py-0.5 text-[10px] font-mono text-[#0A070B] transition-colors cursor-pointer"
                  >
                    {token}
                  </button>
                ))}
              </div>
            </div>

            {previewMode ? (
              <div className="rounded-2xl border border-black/10 bg-[#F4F7F7] px-4 py-4 text-sm text-[#0A070B] whitespace-pre-wrap min-h-[210px] leading-relaxed">
                {previewBuyer ? (
                  <>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#BD5172] mb-2 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" aria-hidden="true" />
                      Preview for {previewBuyer.companyName} ({previewBuyer.email})
                    </div>
                    {previewTemplate(body, previewBuyer)}
                  </>
                ) : (
                  body
                )}
              </div>
            ) : (
              <textarea
                ref={bodyRef}
                id="email-body"
                required
                rows={9}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="w-full rounded-2xl border border-black/15 bg-[#F4F7F7] px-4 py-3 text-sm text-[#0A070B] leading-relaxed"
              />
            )}
          </div>

          {/* Product Presentation PDF */}
          <div>
            <span className="block text-[11px] uppercase tracking-[0.1em] font-semibold text-[#0A070B] mb-1.5">
              Product Presentation PDF
            </span>
            {pdfFile ? (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#184857]/25 bg-[#dce9ec]/75 px-4 py-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="w-5 h-5 text-[#184857] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#0A070B] truncate">{pdfFile.name}</div>
                    <div className="text-[11px] text-[#0A070B] tabular-nums">
                      {(pdfFile.size / 1024).toFixed(1)} KB · PDF Presentation
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPdfFile(null);
                    if (pdfInputRef.current) pdfInputRef.current.value = "";
                  }}
                  aria-label="Remove PDF attachment"
                  className="p-1.5 rounded-full text-[#0A070B] hover:text-[#BD5172] hover:bg-[#f7e4ea] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <label className="flex items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed border-black/20 bg-white/45 hover:bg-[#F4F7F7] px-4 py-4 text-xs font-medium text-[#0A070B] cursor-pointer transition-colors">
                <Paperclip className="w-4 h-4" aria-hidden="true" />
                <span>Attach Product Presentation PDF (max 10 MB)</span>
                <input
                  ref={pdfInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handlePdfChange}
                  className="visually-hidden"
                />
              </label>
            )}
          </div>

          {/* Anti-Spam Controls */}
          <fieldset className="rounded-2xl border border-black/[0.08] bg-white/50 p-4 space-y-3">
            <legend className="px-1.5 text-[11px] uppercase tracking-[0.12em] font-semibold text-[#0A070B] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#184857]" aria-hidden="true" />
              Anti-Spam Pacing Controls
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="dailyLimit" className="block text-xs font-medium text-[#0A070B] mb-1">
                  Daily Sending Limit
                </label>
                <input
                  id="dailyLimit"
                  type="number"
                  min={1}
                  max={200}
                  value={dailyLimit}
                  onChange={(e) => setDailyLimit(Number(e.target.value) || 25)}
                  className="w-full rounded-xl border border-black/15 bg-[#F4F7F7] px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="delaySeconds" className="block text-xs font-medium text-[#0A070B] mb-1">
                  Delay Between Emails (seconds)
                </label>
                <input
                  id="delaySeconds"
                  type="number"
                  min={0}
                  max={60}
                  value={delaySeconds}
                  onChange={(e) => setDelaySeconds(Number(e.target.value) || 0)}
                  className="w-full rounded-xl border border-black/15 bg-[#F4F7F7] px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between text-[11px] text-[#0A070B] mb-1">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" aria-hidden="true" />
                  Today&apos;s quota usage
                </span>
                <span className="font-semibold text-[#0A070B] tabular-nums">
                  {sentToday} / {dailyLimit} emails
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-black/[0.08] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    quotaPct >= 90 ? "bg-[#BD5172]" : quotaPct >= 60 ? "bg-[#4484B5]" : "bg-[#184857]"
                  }`}
                  style={{ width: `${quotaPct}%` }}
                />
              </div>
            </div>
          </fieldset>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-black/[0.07]">
            <span className="text-xs text-[#0A070B]">
              <strong className="text-[#0A070B] tabular-nums">{activeSelectedIds.size}</strong> recipient
              {activeSelectedIds.size === 1 ? "" : "s"} selected
              {pdfFile ? " · PDF attached" : ""}
            </span>
            <button
              type="submit"
              disabled={sending || activeSelectedIds.size === 0}
              className="inline-flex items-center gap-2 rounded-full bg-[#F4F7F7] border-[1.5px] border-[#0A070B] px-6 py-2.5 text-xs font-semibold text-[#0A070B] hover:bg-[#0A070B] hover:text-[#F4F7F7] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {sending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  Sending Campaign...
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  {emailConfigured ? "Send Campaign" : "Send & Log (Simulated)"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Email Logs Table */}
      <section className="glass-card rounded-[28px] overflow-hidden">
        <div className="px-6 py-5 border-b border-black/[0.07]">
          <h2 className="font-editorial text-2xl font-medium text-[#0A070B] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#184857]" aria-hidden="true" />
            Sent Campaign Log ({logs.length})
          </h2>
          <p className="text-xs text-[#0A070B] mt-0.5">
            Every dispatched or simulated message is permanently recorded
          </p>
        </div>
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="outreach-log-caption"
          className="data-table-wrapper"
        >
          <table className="w-full min-w-[780px] text-left text-xs">
            <caption id="outreach-log-caption" className="visually-hidden">
              Logged outreach emails and delivery statuses
            </caption>
            <thead className="bg-white/40 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0A070B]">
              <tr>
                <th scope="col" className="px-6 py-3.5 border-b border-black/[0.07]">Company &amp; Email</th>
                <th scope="col" className="px-6 py-3.5 border-b border-black/[0.07]">Campaign</th>
                <th scope="col" className="px-6 py-3.5 border-b border-black/[0.07]">Subject</th>
                <th scope="col" className="px-6 py-3.5 border-b border-black/[0.07]">Attachment</th>
                <th scope="col" className="px-6 py-3.5 border-b border-black/[0.07]">Status</th>
                <th scope="col" className="px-6 py-3.5 border-b border-black/[0.07] text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05]">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-[#0A070B]">
                    No campaign emails logged yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/45">
                    <td className="px-6 py-3.5">
                      <div className="font-medium text-[#0A070B]">{log.companyName}</div>
                      <div className="font-mono text-[11px] text-[#0A070B]">{log.recipientEmail}</div>
                    </td>
                    <td className="px-6 py-3.5 text-[#0A070B] whitespace-nowrap">{log.campaignName}</td>
                    <td className="px-6 py-3.5 text-[#0A070B] max-w-xs truncate">{log.subject}</td>
                    <td className="px-6 py-3.5">
                      {log.attachmentName ? (
                        <span className="glass-pill rounded-full inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-medium text-[#0A070B]">
                          <Paperclip className="w-3 h-3" aria-hidden="true" />
                          {log.attachmentName}
                        </span>
                      ) : (
                        <span className="text-[#4484B5]">—</span>
                      )}
                    </td>
                    <td className="px-6 py-3.5">
                      <ActivityStatusBadge status={log.status} />
                    </td>
                    <td className="px-6 py-3.5 text-[#0A070B] text-right tabular-nums whitespace-nowrap">
                      {new Intl.DateTimeFormat("en-US", {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      }).format(new Date(log.sentAt))}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
