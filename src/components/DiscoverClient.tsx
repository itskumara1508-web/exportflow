"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Compass,
  MapPin,
  Briefcase,
  BookOpen,
  Globe,
  Search,
  CheckCircle2,
  ShieldBan,
  ArrowRight,
  Clock,
  Sparkles,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { ToastBanner, type ToastMessage } from "./Toast";

interface DiscoveryLeadRow {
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
  sourcePlatform: string;
}

interface DiscoveryResponse {
  mode: "live" | "simulated";
  note: string;
  foundCount: number;
  added: Array<{ id: string; companyName: string; email: string }>;
  duplicates: Array<{ companyName: string; email: string; websiteDomain: string; reason: string }>;
  leads: DiscoveryLeadRow[];
}

interface DiscoveryRunHistory {
  id: string;
  productKeyword: string;
  country: string;
  state: string;
  city: string;
  source: string;
  foundCount: number;
  addedCount: number;
  duplicateCount: number;
  mode: string;
  createdAt: string;
}

const TARGET_SOURCES = [
  { value: "Google Maps", label: "Google Maps", desc: "Local showrooms & stores", icon: MapPin },
  { value: "LinkedIn", label: "LinkedIn", desc: "Buying directors & VPs", icon: Briefcase },
  {
    value: "Business Directories",
    label: "Business Directories",
    desc: "Trade & wholesale lists",
    icon: BookOpen,
  },
  {
    value: "Company Websites",
    label: "Company Websites",
    desc: "Direct brand portals",
    icon: Globe,
  },
] as const;

const QUICK_PRESETS = [
  { keyword: "singing bowls", country: "United States", state: "Texas", city: "Houston" },
  { keyword: "home decor", country: "United States", state: "California", city: "San Francisco" },
  { keyword: "brass handicrafts", country: "United States", state: "New York", city: "New York" },
  { keyword: "meditation accessories", country: "United Kingdom", state: "", city: "London" },
];

export function DiscoverClient() {
  const [productKeyword, setProductKeyword] = useState("singing bowls");
  const [country, setCountry] = useState("United States");
  const [state, setState] = useState("Texas");
  const [city, setCity] = useState("Houston");
  const [source, setSource] = useState<string>("Google Maps");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<DiscoveryResponse | null>(null);
  const [history, setHistory] = useState<DiscoveryRunHistory[]>([]);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  async function loadHistory() {
    try {
      const res = await fetch("/api/buyers/discover", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setHistory(data.runs || []);
      }
    } catch {
      // non-fatal
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/buyers/discover", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.runs) setHistory(data.runs);
      })
      .catch(() => {
        // non-fatal
      });
    return () => {
      active = false;
    };
  }, []);

  function showToast(kind: ToastMessage["kind"], text: string) {
    setToast({ id: Date.now(), kind, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 5000);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!productKeyword.trim() || !country.trim()) {
      showToast("error", "Product keyword and country are required.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/buyers/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productKeyword: productKeyword.trim(),
          country: country.trim(),
          state: state.trim(),
          city: city.trim(),
          source,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Discovery failed");
      }
      setResult(data);
      showToast(
        "success",
        `Discovery complete: ${data.added.length} new leads saved, ${data.duplicates.length} duplicate(s) blocked.`
      );
      loadHistory();
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Could not run discovery");
    } finally {
      setSubmitting(false);
    }
  }

  const dupEmailSet = new Set(
    (result?.duplicates || []).map((d) => d.email.toLowerCase())
  );

  return (
    <div className="space-y-7">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Search Form */}
        <section className="xl:col-span-7 glass-card rounded-[28px] p-6 sm:p-7">
          <div className="mb-5">
            <h2 className="font-editorial text-2xl font-medium text-[#0A070B] flex items-center gap-2.5">
              <Compass className="w-5 h-5 text-[#0A070B]" aria-hidden="true" />
              Target Buyer Search
            </h2>
            <p className="text-xs text-[#0A070B] mt-1">
              Customize product &amp; target geography. Extracted leads are checked against your database by email &amp; domain automatically.
            </p>
          </div>

          {/* Quick presets */}
          <div className="flex flex-wrap items-center gap-1.5 mb-6">
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0A070B] mr-1">
              Presets
            </span>
            {QUICK_PRESETS.map((p) => (
              <button
                key={`${p.keyword}-${p.city}`}
                type="button"
                onClick={() => {
                  setProductKeyword(p.keyword);
                  setCountry(p.country);
                  setState(p.state);
                  setCity(p.city);
                }}
                className="glass-pill rounded-full hover:bg-[#0A070B] hover:text-[#F4F7F7] px-3 py-1 text-[10px] font-medium uppercase tracking-[0.05em] text-[#0A070B] transition-colors cursor-pointer"
              >
                {p.keyword} · {p.city}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="productKeyword"
                  className="block text-[11px] uppercase tracking-[0.1em] font-semibold text-[#0A070B] mb-1.5"
                >
                  Product Keyword <span aria-hidden="true" className="text-[#BD5172]">*</span>
                </label>
                <input
                  id="productKeyword"
                  name="productKeyword"
                  type="text"
                  required
                  value={productKeyword}
                  onChange={(e) => setProductKeyword(e.target.value)}
                  placeholder="e.g., singing bowls, home decor"
                  className="w-full rounded-2xl border border-black/15 bg-[#F4F7F7] px-4 py-2.5 text-sm text-[#0A070B] placeholder:text-[#4484B5] min-h-[44px]"
                />
              </div>

              <div>
                <label
                  htmlFor="country"
                  className="block text-[11px] uppercase tracking-[0.1em] font-semibold text-[#0A070B] mb-1.5"
                >
                  Country <span aria-hidden="true" className="text-[#BD5172]">*</span>
                </label>
                <input
                  id="country"
                  name="country"
                  type="text"
                  required
                  list="export-countries"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="United States"
                  className="w-full rounded-2xl border border-black/15 bg-[#F4F7F7] px-4 py-2.5 text-sm text-[#0A070B] placeholder:text-[#4484B5] min-h-[44px]"
                />
                <datalist id="export-countries">
                  <option value="United States" />
                  <option value="Canada" />
                  <option value="United Kingdom" />
                  <option value="Germany" />
                  <option value="Australia" />
                  <option value="Netherlands" />
                  <option value="France" />
                  <option value="UAE" />
                </datalist>
              </div>

              <div>
                <label
                  htmlFor="state"
                  className="block text-[11px] uppercase tracking-[0.1em] font-semibold text-[#0A070B] mb-1.5"
                >
                  State / Region
                </label>
                <input
                  id="state"
                  name="state"
                  type="text"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  placeholder="e.g., Texas"
                  className="w-full rounded-2xl border border-black/15 bg-[#F4F7F7] px-4 py-2.5 text-sm text-[#0A070B] placeholder:text-[#4484B5] min-h-[44px]"
                />
              </div>

              <div>
                <label
                  htmlFor="city"
                  className="block text-[11px] uppercase tracking-[0.1em] font-semibold text-[#0A070B] mb-1.5"
                >
                  City
                </label>
                <input
                  id="city"
                  name="city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g., Houston"
                  className="w-full rounded-2xl border border-black/15 bg-[#F4F7F7] px-4 py-2.5 text-sm text-[#0A070B] placeholder:text-[#4484B5] min-h-[44px]"
                />
              </div>
            </div>

            <fieldset>
              <legend className="block text-[11px] uppercase tracking-[0.1em] font-semibold text-[#0A070B] mb-2">
                Target Source Platform
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {TARGET_SOURCES.map((opt) => {
                  const Icon = opt.icon;
                  const checked = source === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={`flex items-start gap-3 rounded-2xl border p-3.5 cursor-pointer transition-colors ${
                        checked
                          ? "border-[#0A070B] bg-white/90 shadow-xs"
                          : "border-black/10 bg-white/45 hover:bg-white/70"
                      }`}
                    >
                      <input
                        type="radio"
                        name="source"
                        value={opt.value}
                        checked={checked}
                        onChange={() => setSource(opt.value)}
                        className="mt-0.5 accent-[#0A070B]"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-sm font-medium text-[#0A070B]">
                          <Icon className="w-4 h-4 text-[#0A070B]" aria-hidden="true" />
                          {opt.label}
                        </div>
                        <p className="text-xs text-[#0A070B] mt-0.5">{opt.desc}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-black/[0.07]">
              <p className="text-xs text-[#0A070B] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#4484B5]" aria-hidden="true" />
                Connect Google Maps API Key in{" "}
                <Link href="/settings" className="text-[#0A070B] font-semibold underline underline-offset-2">
                  Settings
                </Link>{" "}
                for live Places results.
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-full bg-[#F4F7F7] border-[1.5px] border-[#0A070B] px-6 py-2.5 text-xs font-semibold text-[#0A070B] hover:bg-[#0A070B] hover:text-[#F4F7F7] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    Scanning Sources...
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" aria-hidden="true" />
                    Discover &amp; Save Buyers
                  </>
                )}
              </button>
            </div>
          </form>
        </section>

        {/* Recent Discovery Runs */}
        <section className="xl:col-span-5 glass-card rounded-[28px] p-6 sm:p-7">
          <h2 className="font-editorial text-2xl font-medium text-[#0A070B] mb-1">
            Recent Searches
          </h2>
          <p className="text-xs text-[#0A070B] mb-5">
            Latest discovery runs &amp; duplicate shield metrics
          </p>
          <div className="space-y-3">
            {history.length === 0 ? (
              <p className="text-sm text-[#0A070B] py-6 text-center">
                No discovery searches run yet.
              </p>
            ) : (
              history.slice(0, 6).map((run) => (
                <div
                  key={run.id}
                  className="rounded-2xl border border-black/[0.07] bg-white/55 p-4 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#0A070B] truncate">
                      {run.productKeyword}{" "}
                      <span className="font-normal text-[#0A070B]">
                        in {[run.city, run.state, run.country].filter(Boolean).join(", ")}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px]">
                      <span className="glass-pill rounded-full px-2.5 py-0.5 text-[#0A070B]">
                        {run.source}
                      </span>
                      <span className="text-[#184857] font-semibold">
                        +{run.addedCount} added
                      </span>
                      {run.duplicateCount > 0 && (
                        <span className="text-[#BD5172] font-semibold">
                          {run.duplicateCount} blocked
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-[11px] text-[#0A070B] flex items-center gap-1 shrink-0 whitespace-nowrap">
                    <Clock className="w-3 h-3" aria-hidden="true" />
                    {new Intl.DateTimeFormat("en-US", {
                      month: "short",
                      day: "numeric",
                    }).format(new Date(run.createdAt))}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Discovery Results */}
      {result && (
        <section className="glass-card rounded-[28px] overflow-hidden">
          <div className="px-6 py-5 border-b border-black/[0.07] flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-editorial text-2xl font-medium text-[#0A070B]">
                Extraction Results
              </h2>
              <p className="text-xs text-[#0A070B] mt-0.5">{result.note}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="glass-pill rounded-full px-3 py-1 text-[11px] font-medium text-[#0A070B]">
                Found: {result.foundCount}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#dce9ec]/90 px-3 py-1 text-[11px] font-medium text-[#184857]">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                Saved: {result.added.length}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#f7e4ea]/90 px-3 py-1 text-[11px] font-medium text-[#BD5172]">
                <ShieldBan className="w-3.5 h-3.5" aria-hidden="true" />
                Blocked: {result.duplicates.length}
              </span>
              <Link
                href="/buyers"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F7F7] border-[1.5px] border-[#0A070B] px-4 py-1.5 text-[11px] font-semibold text-[#0A070B] hover:bg-[#0A070B] hover:text-[#F4F7F7]"
              >
                Open Buyers
                <ArrowRight className="w-3 h-3" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-labelledby="discover-results-caption"
            className="data-table-wrapper"
          >
            <table className="w-full min-w-[900px] text-left text-sm">
              <caption id="discover-results-caption" className="visually-hidden">
                Discovered buyer leads with duplicate check status
              </caption>
              <thead className="bg-white/40 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0A070B]">
                <tr>
                  <th scope="col" className="px-6 py-3.5 border-b border-black/[0.07]">Company / Showroom</th>
                  <th scope="col" className="px-6 py-3.5 border-b border-black/[0.07]">Contact &amp; Role</th>
                  <th scope="col" className="px-6 py-3.5 border-b border-black/[0.07]">Phone</th>
                  <th scope="col" className="px-6 py-3.5 border-b border-black/[0.07]">Email</th>
                  <th scope="col" className="px-6 py-3.5 border-b border-black/[0.07]">Website</th>
                  <th scope="col" className="px-6 py-3.5 border-b border-black/[0.07]">Source</th>
                  <th scope="col" className="px-6 py-3.5 border-b border-black/[0.07]">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05]">
                {result.leads.map((lead, idx) => {
                  const isDup = dupEmailSet.has(lead.email.toLowerCase());
                  const dupMatch = result.duplicates.find(
                    (d) => d.email.toLowerCase() === lead.email.toLowerCase()
                  );
                  return (
                    <tr
                      key={`${lead.email}-${idx}`}
                      className={isDup ? "bg-[#f7e4ea]/45" : "hover:bg-white/45"}
                    >
                      <td className="px-6 py-3.5 font-medium text-[#0A070B]">
                        <div>{lead.companyName}</div>
                        <div className="text-[11px] font-normal text-[#0A070B]">
                          {[lead.city, lead.state, lead.country].filter(Boolean).join(", ")}
                        </div>
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="text-[#0A070B] text-xs font-medium">{lead.contactPerson}</div>
                        <div className="text-[11px] text-[#0A070B]">{lead.title}</div>
                      </td>
                      <td className="px-6 py-3.5 text-xs text-[#0A070B] tabular-nums whitespace-nowrap">
                        {lead.phone}
                      </td>
                      <td className="px-6 py-3.5 text-[#0A070B] font-mono text-[11px]">
                        {lead.email}
                      </td>
                      <td className="px-6 py-3.5">
                        {lead.website ? (
                          <a
                            href={lead.website}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-[#0A070B] underline underline-offset-2 max-w-[180px] truncate"
                          >
                            {lead.website.replace(/^https?:\/\/(www\.)?/, "")}
                            <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                          </a>
                        ) : (
                          <span className="text-xs text-[#4484B5]">—</span>
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-[11px] text-[#0A070B] whitespace-nowrap">
                        {lead.sourcePlatform}
                      </td>
                      <td className="px-6 py-3.5 whitespace-nowrap">
                        {isDup ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#f7e4ea]/90 px-2.5 py-0.5 text-[11px] font-medium text-[#BD5172]">
                            <ShieldBan className="w-3 h-3" aria-hidden="true" />
                            {dupMatch?.reason || "Duplicate"}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#dce9ec]/90 px-2.5 py-0.5 text-[11px] font-medium text-[#184857]">
                            <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                            Saved
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
