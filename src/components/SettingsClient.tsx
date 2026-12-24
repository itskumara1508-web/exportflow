"use client";

import React, { useEffect, useState } from "react";
import {
  Sparkles,
  Mail,
  MapPin,
  Sliders,
  Save,
  Eye,
  EyeOff,
  CheckCircle2,
  Trash2,
  ShieldAlert,
  Loader2,
} from "lucide-react";
import { ToastBanner, type ToastMessage } from "./Toast";

interface SettingMeta {
  value: string;
  configured: boolean;
  source: "env" | "local" | "unset";
  isSecret: boolean;
}

interface IntegrationSummary {
  geminiConfigured: boolean;
  emailConfigured: boolean;
  emailProvider: string;
  mapsConfigured: boolean;
}

function SourceBadge({ meta }: { meta?: SettingMeta }) {
  if (!meta || meta.source === "unset") {
    return (
      <span className="rounded-full bg-black/[0.05] px-2.5 py-0.5 text-[10px] font-medium text-[#0A070B]">
        Not set
      </span>
    );
  }
  if (meta.source === "env") {
    return (
      <span className="rounded-full bg-[#dce9ec]/90 px-2.5 py-0.5 text-[10px] font-medium text-[#184857]">
        ENV Active
      </span>
    );
  }
  return (
    <span className="rounded-full bg-[#f1ebfa]/90 px-2.5 py-0.5 text-[10px] font-medium text-[#BD5172]">
      Local Config
    </span>
  );
}

export function SettingsClient() {
  const [metaMap, setMetaMap] = useState<Record<string, SettingMeta>>({});
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [integrations, setIntegrations] = useState<IntegrationSummary | null>(null);
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  function showToast(kind: ToastMessage["kind"], text: string) {
    setToast({ id: Date.now(), kind, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 5000);
  }

  function applySettingsPayload(
    settings: Record<string, SettingMeta>,
    integ: IntegrationSummary
  ) {
    setMetaMap(settings);
    setIntegrations(integ);
    const nextVals: Record<string, string> = {};
    for (const [k, v] of Object.entries(settings)) {
      nextVals[k] = v.value;
    }
    setFormValues(nextVals);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/settings", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load settings");
        return res.json();
      })
      .then((data) => {
        if (active) applySettingsPayload(data.settings, data.integrations);
      })
      .catch((err) => {
        if (active) showToast("error", err instanceof Error ? err.message : "Could not load settings");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings: formValues }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      applySettingsPayload(data.settings, data.integrations);
      showToast("success", "Settings saved securely to local configuration.");
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  async function handleClear(key: string) {
    try {
      const res = await fetch(`/api/settings?key=${encodeURIComponent(key)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not clear key");
      applySettingsPayload(data.settings, data.integrations);
      showToast("info", `Cleared saved local value for ${key}.`);
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Clear failed");
    }
  }

  function renderField(
    key: string,
    label: string,
    opts?: { placeholder?: string; helper?: string; type?: string; secret?: boolean }
  ) {
    const meta = metaMap[key];
    const isSecret = Boolean(opts?.secret || meta?.isSecret);
    const revealed = Boolean(showSecrets[key]);
    const isEnv = meta?.source === "env";

    return (
      <div key={key}>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <label
            htmlFor={`setting-${key}`}
            className="text-[11px] uppercase tracking-[0.08em] font-semibold text-[#0A070B]"
          >
            {label}
          </label>
          <div className="flex items-center gap-1.5">
            <SourceBadge meta={meta} />
            {isSecret && meta?.source === "local" && (
              <button
                type="button"
                onClick={() => handleClear(key)}
                aria-label={`Clear ${label}`}
                title="Clear saved local value"
                className="p-0.5 rounded-full text-[#184857] hover:text-[#BD5172] cursor-pointer"
              >
                <Trash2 className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
        <div className="relative">
          <input
            id={`setting-${key}`}
            type={isSecret && !revealed ? "password" : opts?.type || "text"}
            value={formValues[key] ?? ""}
            onChange={(e) => setFormValues((prev) => ({ ...prev, [key]: e.target.value }))}
            placeholder={opts?.placeholder || ""}
            disabled={isEnv}
            autoComplete="off"
            spellCheck={false}
            className={`w-full rounded-2xl border border-black/15 px-4 py-2.5 text-sm font-mono ${
              isSecret ? "pr-11" : ""
            } ${
              isEnv
                ? "bg-black/[0.04] text-[#0A070B] cursor-not-allowed"
                : "bg-[#F4F7F7] text-[#0A070B]"
            }`}
          />
          {isSecret && (
            <button
              type="button"
              onClick={() => setShowSecrets((p) => ({ ...p, [key]: !p[key] }))}
              aria-label={revealed ? `Hide ${label}` : `Show ${label}`}
              aria-pressed={revealed}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#0A070B] hover:text-[#0A070B] cursor-pointer"
            >
              {revealed ? (
                <EyeOff className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Eye className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
        {opts?.helper && <p className="text-[11px] text-[#0A070B] mt-1">{opts.helper}</p>}
        {isEnv && (
          <p className="text-[11px] text-[#184857] mt-1">
            Managed by environment variable (<code className="font-mono">{key}</code>).
          </p>
        )}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4 max-w-4xl">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-44 rounded-[28px] glass-card animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      {/* Status Summary */}
      {integrations && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="glass-card rounded-[24px] p-5 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-full bg-[#F4F7F7] border border-black/[0.06] flex items-center justify-center text-[#BD5172]">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <div className="text-xs font-semibold text-[#0A070B]">Gemini AI</div>
              <div className="text-xs text-[#0A070B]">
                {integrations.geminiConfigured ? "Live API Active" : "Smart Rule Fallback"}
              </div>
            </div>
          </div>

          <div className="glass-card rounded-[24px] p-5 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-full bg-[#F4F7F7] border border-black/[0.06] flex items-center justify-center text-[#4484B5]">
              <Mail className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <div className="text-xs font-semibold text-[#0A070B]">Email Service</div>
              <div className="text-xs text-[#0A070B]">{integrations.emailProvider}</div>
            </div>
          </div>

          <div className="glass-card rounded-[24px] p-5 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-full bg-[#F4F7F7] border border-black/[0.06] flex items-center justify-center text-[#184857]">
              <MapPin className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <div className="text-xs font-semibold text-[#0A070B]">Google Maps API</div>
              <div className="text-xs text-[#0A070B]">
                {integrations.mapsConfigured ? "Places Live" : "Simulated Discovery"}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Security Note */}
      <div className="rounded-2xl bg-[#e4eef6]/75 border border-[#4484B5]/15 px-5 py-3.5 text-xs text-[#184857] flex items-start gap-2.5">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          For production deployments, store secrets inside <code className="font-mono font-semibold">.env.local</code> or your host&apos;s environment variables — they automatically take precedence over local SQLite settings and are never returned unmasked.
        </p>
      </div>

      {/* Gemini AI Card */}
      <section className="glass-card rounded-[28px] p-6 sm:p-7 space-y-5">
        <div className="flex items-center gap-3 pb-3 border-b border-black/[0.07]">
          <Sparkles className="w-5 h-5 text-[#BD5172]" aria-hidden="true" />
          <div>
            <h2 className="font-editorial text-2xl font-medium text-[#0A070B]">
              Gemini AI Classifier
            </h2>
            <p className="text-xs text-[#0A070B]">
              Classifies leads into B2B Buyer, Wholesaler, Retailer, or Individual
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {renderField("GEMINI_API_KEY", "Gemini API Key", {
            secret: true,
            placeholder: "AIzaSy...",
            helper: "Leave blank to use ExportFlow's smart rule classifier.",
          })}
          {renderField("GEMINI_MODEL", "Gemini Model", {
            placeholder: "gemini-2.5-flash",
            helper: "Recommended: gemini-2.5-flash.",
          })}
        </div>
      </section>

      {/* Email Credentials Card */}
      <section className="glass-card rounded-[28px] p-6 sm:p-7 space-y-5">
        <div className="flex items-center gap-3 pb-3 border-b border-black/[0.07]">
          <Mail className="w-5 h-5 text-[#0A070B]" aria-hidden="true" />
          <div>
            <h2 className="font-editorial text-2xl font-medium text-[#0A070B]">
              Gmail / SMTP Credentials
            </h2>
            <p className="text-xs text-[#0A070B]">
              Use a Gmail App Password or custom SMTP server credentials
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {renderField("GMAIL_USER", "Gmail Address", { type: "email", placeholder: "exports@yourcompany.com" })}
          {renderField("GMAIL_APP_PASSWORD", "Gmail App Password", { secret: true, placeholder: "16-character app password" })}
          {renderField("SMTP_HOST", "Custom SMTP Host", { placeholder: "smtp.yourdomain.com" })}
          {renderField("SMTP_PORT", "SMTP Port", { placeholder: "587" })}
          {renderField("SMTP_USER", "SMTP Username", { placeholder: "user@yourdomain.com" })}
          {renderField("SMTP_PASS", "SMTP Password", { secret: true, placeholder: "••••••••" })}
          {renderField("SMTP_FROM_NAME", "Sender Display Name", { placeholder: "ExportFlow Trade Desk" })}
          {renderField("REPLY_TO_EMAIL", "Reply-To Email", { type: "email", placeholder: "sales@yourcompany.com" })}
        </div>
      </section>

      {/* Discovery API Card */}
      <section className="glass-card rounded-[28px] p-6 sm:p-7 space-y-5">
        <div className="flex items-center gap-3 pb-3 border-b border-black/[0.07]">
          <MapPin className="w-5 h-5 text-[#184857]" aria-hidden="true" />
          <div>
            <h2 className="font-editorial text-2xl font-medium text-[#0A070B]">
              Google Maps / Places API
            </h2>
            <p className="text-xs text-[#0A070B]">
              Powers live showroom and retail buyer lookup inside Buyer Discovery
            </p>
          </div>
        </div>
        <div className="max-w-lg">
          {renderField("GOOGLE_MAPS_API_KEY", "Google Maps API Key", {
            secret: true,
            placeholder: "AIzaSy...",
            helper: "Enable Places API (New) in Google Cloud Console.",
          })}
        </div>
      </section>

      {/* Defaults Card */}
      <section className="glass-card rounded-[28px] p-6 sm:p-7 space-y-5">
        <div className="flex items-center gap-3 pb-3 border-b border-black/[0.07]">
          <Sliders className="w-5 h-5 text-[#0A070B]" aria-hidden="true" />
          <div>
            <h2 className="font-editorial text-2xl font-medium text-[#0A070B]">
              Export Defaults &amp; Pacing
            </h2>
            <p className="text-xs text-[#0A070B]">
              Customize default product focus, target market &amp; anti-spam limits
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {renderField("DEFAULT_PRODUCT_KEYWORD", "Default Product Keyword", { placeholder: "singing bowls" })}
          {renderField("DEFAULT_COUNTRY", "Default Target Country", { placeholder: "United States" })}
          {renderField("DAILY_SEND_LIMIT", "Default Daily Send Limit", { type: "number", placeholder: "25" })}
          {renderField("SEND_DELAY_SECONDS", "Default Delay Between Emails (sec)", { type: "number", placeholder: "5" })}
        </div>
      </section>

      <div className="flex items-center justify-between gap-4 pt-1">
        <span className="inline-flex items-center gap-1.5 text-xs text-[#0A070B]">
          <CheckCircle2 className="w-4 h-4 text-[#184857]" aria-hidden="true" />
          Secrets remain masked in UI responses
        </span>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-[#F4F7F7] border-[1.5px] border-[#0A070B] px-6 py-2.5 text-xs font-semibold text-[#0A070B] hover:bg-[#0A070B] hover:text-[#F4F7F7] disabled:opacity-60 transition-colors cursor-pointer"
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              Saving...
            </>
          ) : (
            <>
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              Save Configuration
            </>
          )}
        </button>
      </div>

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </form>
  );
}
