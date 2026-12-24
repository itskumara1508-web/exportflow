"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  RefreshCw,
  Paperclip,
  Compass,
  Mail,
  ShieldAlert,
  Sparkles,
  Send,
  Users,
  CheckCircle2,
  Building2,
  ShieldBan,
  TrendingUp,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import type { DashboardData } from "@/lib/types";
import { ActivityStatusBadge } from "./Badges";

const CHART_COLORS = [
  "#184857",
  "#4484B5",
  "#BD5172",
  "#0A070B",
  "#6E9EC2",
  "#2F6A7A",
  "#D47D99",
  "#5E6B75",
];

const HERO_SLIDES = [
  {
    line1: "EXPORT",
    line2: "FLOW",
    caption:
      "ExportFlow is a precision-built B2B discovery & outreach desk crafted for Indian exporters entering global markets.",
    narrative:
      "Our trade spirit represents the craft behind every hand-hammered piece. We discover verified US wellness showrooms, boutiques, and home decor importers — blocking duplicates automatically and delivering personalized PDF proposals.",
    pills: ["EXPORTFLOW", "SINGING BOWLS", "HOME DECOR", "GEMINI AI", "PDF MAIL", "03+"],
    ctaLabel: "Launch Discovery",
    ctaHref: "/discover",
  },
  {
    line1: "SINGING",
    line2: "BOWLS",
    caption:
      "Curated wholesale sourcing for sound sanctuaries, meditation studios, and boutique galleries across the United States.",
    narrative:
      "From Houston showrooms to Sedona galleries and Brooklyn design collectives, ExportFlow enriches every lead with syntax & MX validation, AI buyer qualification, and disciplined anti-spam outreach pacing.",
    pills: ["TEXAS", "CALIFORNIA", "ARIZONA", "NEW YORK", "WASHINGTON", "US B2B"],
    ctaLabel: "View Buyers",
    ctaHref: "/buyers",
  },
  {
    line1: "GLOBAL",
    line2: "REACH",
    caption:
      "Send tailored B2B introductions with attached product presentation PDFs and track every response in real time.",
    narrative:
      "Connect your Gemini API key, Google Maps Places search, and Gmail or custom SMTP credentials in seconds — or test the entire workflow immediately using our intelligent mock and dry-run engines.",
    pills: ["SMTP LIVE", "CSV IMPORT", "DEDUP SHIELD", "AUTO MX", "ANALYTICS", "05+"],
    ctaLabel: "Open Outreach",
    ctaHref: "/outreach",
  },
];

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function DashboardClient() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<"activity" | "outreach">("activity");
  const [slideIdx, setSlideIdx] = useState(0);

  async function loadDashboard() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to fetch dashboard data");
      const json: DashboardData = await res.json();
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load dashboard");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/dashboard", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch dashboard data");
        return res.json();
      })
      .then((json: DashboardData) => {
        if (active) setData(json);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Could not load dashboard");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const slide = HERO_SLIDES[slideIdx];
  const prevSlide = () =>
    setSlideIdx((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  const nextSlide = () => setSlideIdx((i) => (i + 1) % HERO_SLIDES.length);

  const kpiCards = data
    ? [
        {
          label: "Total Leads",
          value: data.kpis.totalLeads,
          sub: `${data.kpis.pendingValidation} pending validation`,
          icon: Users,
        },
        {
          label: "Valid Emails",
          value: data.kpis.validEmails,
          sub:
            data.kpis.totalLeads > 0
              ? `${Math.round((data.kpis.validEmails / data.kpis.totalLeads) * 100)}% deliverable`
              : "No leads yet",
          icon: CheckCircle2,
        },
        {
          label: "B2B Qualified",
          value: data.kpis.b2bQualified,
          sub: "B2B, Wholesalers & Retailers",
          icon: Building2,
        },
        {
          label: "Duplicates Blocked",
          value: data.kpis.duplicatesBlocked,
          sub: "Auto-filtered email & domain",
          icon: ShieldBan,
        },
        {
          label: "Emails Sent",
          value: data.kpis.emailsSent,
          sub: "Campaign messages logged",
          icon: Send,
        },
        {
          label: "Response Rate",
          value: `${data.kpis.responseRate}%`,
          sub: `${data.kpis.repliedOrQualified} replied or qualified`,
          icon: TrendingUp,
        },
      ]
    : [];

  return (
    <div className="w-full">
      {/* FULL-BLEED EDITORIAL HERO — mirroring the uploaded image */}
      <section
        aria-label="ExportFlow featured showcase"
        className="relative w-full overflow-hidden hero-aura border-b border-black/[0.06]"
      >
        {/* Left & Right Circular Frosted Carousel Arrows */}
        <button
          type="button"
          onClick={prevSlide}
          aria-label="Previous showcase slide"
          className="hidden sm:flex items-center justify-center w-11 h-11 rounded-full bg-[#F4F7F7] hover:bg-white shadow-md shadow-black/5 text-[#0A070B] hover:text-[#0A070B] absolute left-4 lg:left-7 top-1/2 -translate-y-1/2 z-20 transition-all cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={nextSlide}
          aria-label="Next showcase slide"
          className="hidden sm:flex items-center justify-center w-11 h-11 rounded-full bg-[#F4F7F7] hover:bg-white shadow-md shadow-black/5 text-[#0A070B] hover:text-[#0A070B] absolute right-4 lg:right-7 top-1/2 -translate-y-1/2 z-20 transition-all cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="max-w-[1440px] mx-auto px-5 sm:px-14 lg:px-16 min-h-[540px] lg:min-h-[610px] grid grid-cols-1 lg:grid-cols-12 items-center gap-8 py-10 lg:py-0 relative">
          {/* Left Column: High-Contrast Serif Title + Frosted Pill Tags */}
          <div className="lg:col-span-4 z-10 flex flex-col justify-between lg:h-[500px] order-1">
            <div className="lg:mt-16">
              <h1 className="font-editorial font-normal text-[58px] sm:text-[74px] xl:text-[84px] leading-[0.94] tracking-[-0.03em] text-[#0A070B]">
                {slide.line1}
                <br />
                {slide.line2}
              </h1>
              <p className="text-[12px] sm:text-[13px] leading-[1.45] text-[#0A070B] max-w-[260px] mt-5">
                {slide.caption}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <Link
                  href={slide.ctaHref}
                  className="inline-flex items-center gap-2 rounded-full bg-[#F4F7F7] border-[1.5px] border-[#0A070B] px-5 py-2.5 text-xs font-semibold text-[#0A070B] hover:bg-[#0A070B] hover:text-[#F4F7F7] transition-colors"
                >
                  {slide.ctaLabel}
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/outreach"
                  className="inline-flex items-center gap-1.5 rounded-full glass-pill px-4 py-2.5 text-xs font-medium text-[#0A070B] hover:bg-[#F4F7F7] transition-colors"
                >
                  Send Campaign
                </Link>
              </div>
            </div>

            {/* Frosted Uppercase Pill Tags (bottom-left like reference) */}
            <div className="flex flex-wrap gap-2 max-w-[280px] mt-8 lg:mt-0">
              {slide.pills.map((pill) => (
                <span
                  key={pill}
                  className="glass-pill rounded-full px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.06em] text-[#0A070B]"
                >
                  {pill}
                </span>
              ))}
            </div>
          </div>

          {/* Center Column: Bespoke Fine-Art Singing Bowl Illustration */}
          <div className="lg:col-span-4 relative flex items-center justify-center order-2 lg:order-2">
            <div className="relative w-full max-w-[440px] lg:max-w-[500px] aspect-square flex items-center justify-center">
              {/* Extra soft radial aura directly behind centerpiece */}
              <div
                aria-hidden="true"
                className="absolute inset-4 rounded-full blur-3xl opacity-80 pointer-events-none"
                style={{
                  background:
                    "radial-gradient(circle at 42% 38%, rgba(208,160,252,0.85), rgba(248,200,156,0.58) 52%, transparent 74%)",
                }}
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/exportflow-hero.jpg"
                alt="Artisanal hand-hammered Indian singing bowl overflowing with botanical leaves"
                className="relative z-10 w-full h-full object-contain select-none pointer-events-none mix-blend-multiply"
                style={{
                  maskImage:
                    "radial-gradient(ellipse 76% 80% at 50% 50%, black 52%, transparent 96%)",
                  WebkitMaskImage:
                    "radial-gradient(ellipse 76% 80% at 50% 50%, black 52%, transparent 96%)",
                }}
              />
            </div>
          </div>

          {/* Right Column: Editorial Narrative + Night-Sky Pill Widget */}
          <div className="lg:col-span-4 z-10 flex flex-col justify-between lg:items-end lg:text-right lg:h-[500px] order-3">
            <div className="hidden lg:block h-10" aria-hidden="true" />

            <div className="max-w-[330px] space-y-3.5">
              <p className="text-[12px] sm:text-[13px] font-medium leading-[1.45] text-[#0A070B]">
                {slide.caption}
              </p>
              <p className="text-[12px] leading-[1.58] text-[#0A070B]">
                {slide.narrative}
              </p>
            </div>

            {/* Signature Bottom-Right Pill Badge (echoing crescent-moon pill in reference) */}
            <Link
              href="/settings"
              className="group mt-7 lg:mt-0 inline-flex items-center justify-between gap-3 w-[210px] h-[72px] rounded-full px-5 text-[#F4F7F7] shadow-[0_12px_28px_-12px_rgba(24,72,87,0.55)] ring-2 ring-[#F4F7F7] transition-transform hover:scale-[1.03] overflow-hidden relative"
              style={{
                background:
                  "radial-gradient(115% 115% at 72% 18%, #4484B5 0%, #184857 62%, #0A070B 100%)",
              }}
            >
              <div className="relative z-10 text-left">
                <div className="text-[10px] uppercase tracking-[0.12em] text-[#F4F7F7]/85">
                  Pipeline
                </div>
                <div className="font-editorial text-xl leading-none mt-1 text-[#F4F7F7] tabular-nums">
                  {data ? `${data.kpis.totalLeads} Buyers` : "Loading"}
                </div>
              </div>
              <div className="relative z-10 flex flex-col items-end">
                <span className="w-6 h-6 rounded-full border-r-2 border-b-0 border-[#F4F7F7]/90 rotate-[-25deg] block mb-1" aria-hidden="true" />
                <span className="text-[9px] uppercase tracking-widest text-[#F4F7F7]/80">
                  Live DB
                </span>
              </div>
            </Link>
          </div>
        </div>

        {/* Mobile slide dots */}
        <div className="flex sm:hidden items-center justify-center gap-2 pb-5">
          {HERO_SLIDES.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setSlideIdx(i)}
              aria-label={`Show slide ${i + 1}`}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                i === slideIdx ? "w-6 bg-[#0A070B]" : "w-1.5 bg-black/20"
              }`}
            />
          ))}
        </div>
      </section>

      {/* ANALYTICS & OPERATIONS SECTION */}
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-12 space-y-10">
        {/* Integration Status Strip */}
        {data && (
          <div className="glass-card rounded-full px-5 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[11px] uppercase tracking-[0.12em] font-semibold text-[#0A070B] mr-1">
                System Mode
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1 text-[11px] font-medium text-[#0A070B] ring-1 ring-inset ring-black/10">
                <Sparkles className="w-3 h-3 text-[#BD5172]" aria-hidden="true" />
                Gemini AI: {data.integrations.geminiConfigured ? "Connected" : "Smart Mock"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1 text-[11px] font-medium text-[#0A070B] ring-1 ring-inset ring-black/10">
                <Mail className="w-3 h-3 text-[#4484B5]" aria-hidden="true" />
                Email: {data.integrations.emailConfigured ? "SMTP Live" : "Simulated"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1 text-[11px] font-medium text-[#0A070B] ring-1 ring-inset ring-black/10">
                <Compass className="w-3 h-3 text-[#184857]" aria-hidden="true" />
                Discovery: {data.integrations.mapsConfigured ? "Places Live" : "Demo Feed"}
              </span>
            </div>

            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={loadDashboard}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0A070B] hover:text-[#0A070B] cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                Refresh
              </button>
              <Link
                href="/settings"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0A070B] hover:opacity-70"
              >
                Configure APIs
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}

        {/* Loading / Error states */}
        {loading && !data ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5" aria-busy="true">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-32 rounded-[24px] glass-card animate-pulse" />
            ))}
          </div>
        ) : error || !data ? (
          <div className="rounded-[24px] glass-card p-6 border border-[#BD5172]/20 text-[#8f2d4c]">
            <p className="font-semibold">Unable to load dashboard metrics</p>
            <p className="text-xs mt-1">{error}</p>
            <button
              type="button"
              onClick={loadDashboard}
              className="mt-4 rounded-full bg-[#F4F7F7] border-[1.5px] border-[#0A070B] px-4 py-2 text-xs font-semibold text-[#0A070B] hover:bg-[#0A070B] hover:text-[#F4F7F7] cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            {/* Editorial KPI Grid */}
            <section aria-label="Key export metrics">
              <div className="flex items-end justify-between gap-4 mb-5">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#0A070B]">
                    01 · Metrics
                  </p>
                  <h2 className="font-editorial text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-[#0A070B] mt-1">
                    Pipeline Snapshot
                  </h2>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {kpiCards.map((card) => {
                  const Icon = card.icon;
                  return (
                    <div
                      key={card.label}
                      className="glass-card rounded-[24px] p-6 flex items-start justify-between gap-4 transition-transform hover:-translate-y-0.5"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] uppercase tracking-[0.14em] font-medium text-[#0A070B]">
                          {card.label}
                        </p>
                        <p className="font-editorial text-[44px] leading-none font-medium text-[#0A070B] mt-3 tabular-nums">
                          {card.value}
                        </p>
                        <p className="text-xs text-[#0A070B] mt-2.5 truncate">{card.sub}</p>
                      </div>
                      <div className="w-11 h-11 rounded-full bg-[#F4F7F7] border border-black/[0.06] flex items-center justify-center shrink-0 text-[#0A070B]">
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Analytics Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <figure className="glass-card rounded-[28px] p-6">
                <div className="flex items-start justify-between gap-3 mb-5">
                  <div>
                    <h2 className="font-editorial text-2xl font-medium text-[#0A070B]">
                      Leads by Source
                    </h2>
                    <figcaption className="text-xs text-[#0A070B] mt-0.5">
                      Distribution across discovery channels &amp; CSV imports
                    </figcaption>
                  </div>
                  <Link
                    href="/discover"
                    className="glass-pill rounded-full px-3.5 py-1.5 text-[11px] font-medium text-[#0A070B] hover:bg-[#F4F7F7] whitespace-nowrap"
                  >
                    Discover →
                  </Link>
                </div>
                <div className="h-[270px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.charts.bySource}
                      margin={{ top: 8, right: 12, left: -16, bottom: 20 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="rgba(20,20,19,0.08)"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="name"
                        tick={{ fill: "#0A070B", fontSize: 11 }}
                        axisLine={{ stroke: "rgba(20,20,19,0.16)" }}
                        tickLine={false}
                        interval={0}
                        angle={-15}
                        textAnchor="end"
                        height={48}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: "#0A070B", fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: "rgba(20,20,19,0.04)" }}
                        contentStyle={{
                          borderRadius: "14px",
                          border: "1px solid rgba(20,20,19,0.1)",
                          background: "rgba(255,255,255,0.92)",
                          fontSize: "12px",
                        }}
                      />
                      <Bar
                        dataKey="count"
                        name="Leads"
                        fill="#184857"
                        radius={[10, 10, 0, 0]}
                        maxBarSize={44}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </figure>

              <figure className="glass-card rounded-[28px] p-6">
                <div className="flex items-start justify-between gap-3 mb-5">
                  <div>
                    <h2 className="font-editorial text-2xl font-medium text-[#0A070B]">
                      Leads by Region
                    </h2>
                    <figcaption className="text-xs text-[#0A070B] mt-0.5">
                      Top target states &amp; countries in your pipeline
                    </figcaption>
                  </div>
                  <Link
                    href="/buyers"
                    className="glass-pill rounded-full px-3.5 py-1.5 text-[11px] font-medium text-[#0A070B] hover:bg-[#F4F7F7] whitespace-nowrap"
                  >
                    View All →
                  </Link>
                </div>
                <div className="h-[270px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.charts.byLocation}
                        dataKey="count"
                        nameKey="name"
                        cx="50%"
                        cy="46%"
                        innerRadius={56}
                        outerRadius={92}
                        paddingAngle={3}
                        stroke="rgba(255,255,255,0.65)"
                        strokeWidth={2}
                      >
                        {data.charts.byLocation.map((_, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={CHART_COLORS[index % CHART_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          borderRadius: "14px",
                          border: "1px solid rgba(20,20,19,0.1)",
                          background: "rgba(255,255,255,0.92)",
                          fontSize: "12px",
                        }}
                      />
                      <Legend
                        verticalAlign="bottom"
                        height={40}
                        iconType="circle"
                        wrapperStyle={{ fontSize: "11px" }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </figure>
            </div>

            {/* Recent Activity & Outreach History Table */}
            <section className="glass-card rounded-[28px] overflow-hidden">
              <div className="px-6 py-5 border-b border-black/[0.07] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#0A070B]">
                    02 · Journal
                  </p>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#0A070B] mt-0.5">
                    Recent Activity &amp; Outreach
                  </h2>
                </div>
                <div
                  className="inline-flex rounded-full bg-black/[0.05] p-1"
                  role="tablist"
                  aria-label="Activity view"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "activity"}
                    onClick={() => setActiveTab("activity")}
                    className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      activeTab === "activity"
                        ? "bg-[#F4F7F7] text-[#0A070B] ring-1 ring-[#0A070B]/25 shadow-xs shadow-xs"
                        : "text-[#0A070B] hover:text-[#0A070B]"
                    }`}
                  >
                    All Activity
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "outreach"}
                    onClick={() => setActiveTab("outreach")}
                    className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      activeTab === "outreach"
                        ? "bg-[#F4F7F7] text-[#0A070B] ring-1 ring-[#0A070B]/25 shadow-xs shadow-xs"
                        : "text-[#0A070B] hover:text-[#0A070B]"
                    }`}
                  >
                    Email Logs ({data.recentEmails.length})
                  </button>
                </div>
              </div>

              <div
                tabIndex={0}
                role="region"
                aria-labelledby="activity-table-caption"
                className="data-table-wrapper"
              >
                {activeTab === "activity" ? (
                  <table className="w-full min-w-[680px] text-left text-sm">
                    <caption id="activity-table-caption" className="visually-hidden">
                      Recent pipeline activity including emails, duplicates blocked, and discovery runs
                    </caption>
                    <thead className="bg-white/40 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0A070B]">
                      <tr>
                        <th scope="col" className="px-6 py-3.5 border-b border-black/[0.07]">Event</th>
                        <th scope="col" className="px-6 py-3.5 border-b border-black/[0.07]">Details</th>
                        <th scope="col" className="px-6 py-3.5 border-b border-black/[0.07]">Status</th>
                        <th scope="col" className="px-6 py-3.5 border-b border-black/[0.07] text-right">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.05]">
                      {data.recentActivity.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-6 py-10 text-center text-sm text-[#0A070B]">
                            No activity recorded yet.
                          </td>
                        </tr>
                      ) : (
                        data.recentActivity.map((item) => (
                          <tr key={item.id} className="hover:bg-white/45 transition-colors">
                            <td className="px-6 py-4 font-medium text-[#0A070B] whitespace-nowrap">
                              <span className="inline-flex items-center gap-2.5">
                                {item.type === "email" && (
                                  <Send className="w-3.5 h-3.5 text-[#0A070B]" aria-hidden="true" />
                                )}
                                {item.type === "duplicate" && (
                                  <ShieldAlert className="w-3.5 h-3.5 text-[#BD5172]" aria-hidden="true" />
                                )}
                                {item.type === "discovery" && (
                                  <Compass className="w-3.5 h-3.5 text-[#4484B5]" aria-hidden="true" />
                                )}
                                {item.title}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-[#0A070B] text-xs max-w-md truncate">
                              {item.subtitle}
                            </td>
                            <td className="px-6 py-4">
                              <ActivityStatusBadge status={item.status} />
                            </td>
                            <td className="px-6 py-4 text-xs text-[#0A070B] text-right tabular-nums whitespace-nowrap">
                              {formatDate(item.timestamp)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                ) : (
                  <table className="w-full min-w-[740px] text-left text-sm">
                    <caption id="activity-table-caption" className="visually-hidden">
                      Outreach email campaign history log
                    </caption>
                    <thead className="bg-white/40 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0A070B]">
                      <tr>
                        <th scope="col" className="px-6 py-3.5 border-b border-black/[0.07]">Recipient</th>
                        <th scope="col" className="px-6 py-3.5 border-b border-black/[0.07]">Subject</th>
                        <th scope="col" className="px-6 py-3.5 border-b border-black/[0.07]">Attachment</th>
                        <th scope="col" className="px-6 py-3.5 border-b border-black/[0.07]">Status</th>
                        <th scope="col" className="px-6 py-3.5 border-b border-black/[0.07] text-right">Sent</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.05]">
                      {data.recentEmails.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-6 py-10 text-center text-sm text-[#0A070B]">
                            No outreach emails sent yet.
                          </td>
                        </tr>
                      ) : (
                        data.recentEmails.map((log) => (
                          <tr key={log.id} className="hover:bg-white/45 transition-colors">
                            <td className="px-6 py-4">
                              <div className="font-medium text-[#0A070B] text-sm">{log.companyName}</div>
                              <div className="text-[11px] font-mono text-[#0A070B]">{log.recipientEmail}</div>
                            </td>
                            <td className="px-6 py-4 text-xs text-[#0A070B] max-w-xs truncate">
                              {log.subject}
                            </td>
                            <td className="px-6 py-4 text-xs text-[#0A070B]">
                              {log.attachmentName ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#F4F7F7] border border-black/10 px-2.5 py-0.5 text-[11px]">
                                  <Paperclip className="w-3 h-3" aria-hidden="true" />
                                  {log.attachmentName}
                                </span>
                              ) : (
                                <span className="text-[#4484B5]">None</span>
                              )}
                            </td>
                            <td className="px-6 py-4">
                              <ActivityStatusBadge status={log.status} />
                            </td>
                            <td className="px-6 py-4 text-xs text-[#0A070B] text-right tabular-nums whitespace-nowrap">
                              {formatDate(log.sentAt)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
