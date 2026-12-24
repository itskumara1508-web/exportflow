"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X, ArrowUpRight } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Overview", meta: "Dashboard & analytics" },
  { href: "/discover", label: "Discover", meta: "Find US & global buyers" },
  { href: "/buyers", label: "Buyers", meta: "Verify & AI classify" },
  { href: "/outreach", label: "Outreach", meta: "PDF email campaigns" },
  { href: "/settings", label: "Settings", meta: "APIs & SMTP config" },
];

const ROUTE_HEADERS: Record<
  string,
  {
    kicker: string;
    title: string;
    subtitle: string;
    pills: string[];
    badgeLabel: string;
    badgeMeta: string;
    badgeHref: string;
  }
> = {
  "/discover": {
    kicker: "01 · Acquisition",
    title: "Buyer Discovery",
    subtitle:
      "Search showrooms, wellness studios, and home decor importers with automatic email and domain deduplication.",
    pills: ["GOOGLE MAPS", "LINKEDIN", "DIRECTORIES", "DEDUP SHIELD"],
    badgeLabel: "Next Step",
    badgeMeta: "Buyer Database",
    badgeHref: "/buyers",
  },
  "/buyers": {
    kicker: "02 · Pipeline",
    title: "Buyer Database",
    subtitle:
      "Validate email deliverability, classify B2B buyers with Gemini AI, and import or export outreach-ready CSVs.",
    pills: ["AUTO MX", "GEMINI AI", "CSV IMPORT", "EXPORT READY"],
    badgeLabel: "Next Step",
    badgeMeta: "Launch Outreach",
    badgeHref: "/outreach",
  },
  "/outreach": {
    kicker: "03 · Campaigns",
    title: "Email Outreach",
    subtitle:
      "Compose personalized wholesale proposals with a Product Presentation PDF and built-in anti-spam pacing.",
    pills: ["PDF ATTACH", "VARIABLES", "SMTP LIVE", "ANTI-SPAM"],
    badgeLabel: "Configure",
    badgeMeta: "Mail Settings",
    badgeHref: "/settings",
  },
  "/settings": {
    kicker: "04 · Configuration",
    title: "Integrations & Keys",
    subtitle:
      "Connect Gemini AI, Gmail or custom SMTP credentials, and Google Maps Places API safely.",
    pills: ["GEMINI API", "GMAIL SMTP", "PLACES API", "ENV SAFE"],
    badgeLabel: "Back to",
    badgeMeta: "Overview",
    badgeHref: "/",
  },
};

function useIndiaClock() {
  const [time, setTime] = useState("");

  useEffect(() => {
    const update = () => {
      try {
        const formatted = new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).format(new Date());
        setTime(`${formatted} IST`);
      } catch {
        setTime("IST");
      }
    };
    update();
    const id = setInterval(update, 30000);
    return () => clearInterval(id);
  }, []);

  return time;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const istTime = useIndiaClock();

  const isHome = pathname === "/";
  const routeHeader = ROUTE_HEADERS[pathname];

  function openMenu() {
    dialogRef.current?.showModal();
    setDrawerOpen(true);
  }

  function closeMenu() {
    dialogRef.current?.close();
    setDrawerOpen(false);
  }

  return (
    <div className="min-h-screen bg-[#C9D2D9] sm:p-3 lg:p-5 flex flex-col">
      <a
        href="#main-content"
        className="visually-hidden focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-[#F4F7F7] focus:border focus:border-[#0A070B] focus:px-5 focus:py-2.5 focus:text-xs focus:font-semibold focus:text-[#0A070B] focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Framed Main Content Panel (#E2E2E2) sitting on Main Page Background (#C9D2D9) */}
      <div className="editorial-panel flex-1 w-full max-w-[1520px] mx-auto flex flex-col overflow-hidden shadow-[0_24px_60px_-28px_rgba(10,7,11,0.28)] border border-black/[0.06]">
        {/* Navigation Background (#E2E2E2) with Navbar text & accents (#0A070B) */}
        <header className="w-full sticky top-0 z-30 bg-[#E2E2E2]/95 backdrop-blur-md border-b border-black/[0.07]">
          <div className="px-5 sm:px-8 lg:px-12 h-[78px] flex items-center justify-between gap-6">
            {/* Left: Brand Bio */}
            <Link
              href="/"
              className="text-[11px] sm:text-[12px] leading-[1.32] tracking-[-0.01em] text-[#0A070B] max-w-[205px] hover:opacity-75 transition-opacity shrink-0"
            >
              <strong className="font-semibold">ExportFlow</strong> is an automated trade desk
              connecting Indian craft exporters with global buyers.
            </Link>

            {/* Center: Navbar Links (#0A070B) */}
            <nav aria-label="Primary" className="hidden md:flex items-center gap-7 lg:gap-9">
              {NAV_ITEMS.map((item) => {
                const isActive =
                  item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`relative py-1 text-[13px] tracking-[-0.01em] transition-colors flex items-center gap-1.5 ${
                      isActive
                        ? "text-[#0A070B] font-semibold"
                        : "text-[#0A070B]/75 hover:text-[#0A070B] font-normal"
                    }`}
                  >
                    {isActive && (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-[#BD5172] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {/* Right: Live Clock + Staggered Menu Lines (#0A070B) */}
            <div className="flex items-center gap-5 sm:gap-8 shrink-0">
              <div className="hidden sm:block text-right text-[10px] leading-[1.35] text-[#0A070B] tabular-nums">
                <div className="font-semibold">New Delhi, IN</div>
                <div className="text-[#0A070B]/65">{istTime || "12:00 IST"}</div>
              </div>

              <button
                type="button"
                onClick={openMenu}
                aria-label="Open navigation menu"
                aria-expanded={drawerOpen}
                className="group p-2 -mr-2 flex flex-col items-end justify-center gap-[5px] min-w-[44px] min-h-[40px] cursor-pointer"
              >
                <span className="block w-11 h-[1.75px] bg-[#0A070B] rounded-full transition-transform group-hover:-translate-x-1" />
                <span className="block w-7 h-[1.75px] bg-[#0A070B] rounded-full transition-all group-hover:w-11" />
              </button>
            </div>
          </div>
        </header>

        {/* Slide-Over Navigation Drawer */}
        <dialog
          ref={dialogRef}
          className="editorial-drawer"
          aria-label="Navigation menu"
          onClose={() => setDrawerOpen(false)}
          onClick={(e) => {
            if (e.target === dialogRef.current) closeMenu();
          }}
        >
          <div className="ml-auto w-[min(420px,92dvw)] h-full bg-[#E2E2E2] hero-aura border-l border-black/10 flex flex-col p-7 sm:p-10 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.18em] text-[#0A070B]/70 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#BD5172]" aria-hidden="true" />
                ExportFlow Index
              </span>
              <button
                type="button"
                onClick={closeMenu}
                aria-label="Close navigation menu"
                autoFocus
                className="w-10 h-10 rounded-full bg-[#F4F7F7] border border-black/10 flex items-center justify-center text-[#0A070B] hover:bg-white cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Drawer navigation" className="my-auto py-8">
              <ul className="space-y-2">
                {NAV_ITEMS.map((item, idx) => {
                  const isActive =
                    item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={closeMenu}
                        aria-current={isActive ? "page" : undefined}
                        className="group flex items-baseline justify-between gap-4 py-3 border-b border-[#0A070B]/12 hover:border-[#184857] transition-colors"
                      >
                        <div className="flex items-baseline gap-4">
                          <span className="text-[11px] font-mono text-[#184857] font-medium">
                            0{idx + 1}
                          </span>
                          <span
                            className={`font-editorial text-4xl sm:text-[42px] leading-none tracking-[-0.02em] text-[#0A070B] ${
                              isActive ? "italic" : "group-hover:italic"
                            }`}
                          >
                            {item.label}
                          </span>
                        </div>
                        <ArrowUpRight
                          className={`w-5 h-5 shrink-0 transition-all ${
                            isActive
                              ? "text-[#BD5172]"
                              : "text-[#0A070B]/50 group-hover:text-[#184857] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          }`}
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="pt-4 border-t border-[#0A070B]/12 flex items-end justify-between gap-4 text-[11px] text-[#0A070B]/75">
              <div>
                <div className="font-semibold text-[#0A070B]">Active Export Line</div>
                <div className="mt-0.5">Singing Bowls &amp; Home Decor → US</div>
              </div>
              <div className="text-right tabular-nums">
                <div className="font-medium text-[#184857]">New Delhi, IN</div>
                <div>{istTime || "IST"}</div>
              </div>
            </div>
          </div>
        </dialog>

        {/* Main Content */}
        <main id="main-content" tabIndex={-1} className="flex-1 outline-none w-full">
          {!isHome && routeHeader && (
            <section className="hero-aura border-b border-[#0A070B]/[0.07] px-5 sm:px-8 lg:px-12 py-10 lg:py-12 mb-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="max-w-2xl">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#184857] font-semibold flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#BD5172]" aria-hidden="true" />
                    {routeHeader.kicker}
                  </p>
                  <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[60px] font-normal tracking-[-0.025em] leading-[0.98] text-[#0A070B] mt-2">
                    {routeHeader.title}
                  </h1>
                  <p className="text-xs sm:text-sm text-[#0A070B]/85 mt-3 leading-relaxed max-w-xl">
                    {routeHeader.subtitle}
                  </p>
                  <div className="flex flex-wrap gap-2 mt-5">
                    {routeHeader.pills.map((pill) => (
                      <span
                        key={pill}
                        className="glass-pill rounded-full px-3.5 py-1 text-[10px] font-medium uppercase tracking-[0.06em] text-[#0A070B]"
                      >
                        {pill}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Matching decorative blue pill widget (#4484B5 -> #184857) on every inner page */}
                <Link
                  href={routeHeader.badgeHref}
                  className="shrink-0 inline-flex items-center justify-between gap-4 w-[215px] h-[68px] rounded-full px-5 text-[#F4F7F7] ring-2 ring-[#F4F7F7] shadow-[0_12px_28px_-14px_rgba(24,72,87,0.55)] transition-transform hover:scale-[1.03]"
                  style={{
                    background:
                      "radial-gradient(120% 120% at 74% 18%, #4484B5 0%, #184857 62%, #0A070B 100%)",
                  }}
                >
                  <div className="text-left">
                    <div className="text-[10px] uppercase tracking-[0.12em] text-[#F4F7F7]/80">
                      {routeHeader.badgeLabel}
                    </div>
                    <div className="font-editorial text-lg leading-none mt-1 text-[#F4F7F7]">
                      {routeHeader.badgeMeta}
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#F4F7F7] shrink-0" aria-hidden="true" />
                </Link>
              </div>
            </section>
          )}

          <div className={isHome ? "w-full" : "px-5 sm:px-8 lg:px-12 pb-16"}>
            {children}
          </div>
        </main>

        {/* Footer */}
        <footer className="px-5 sm:px-8 lg:px-12 py-6 border-t border-[#0A070B]/[0.08] flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#0A070B]/75">
          <span className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#BD5172]" aria-hidden="true" />
            ExportFlow · Automated B2B Export Trade Desk
          </span>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#F4F7F7] border border-[#184857]/25 px-3 py-0.5 uppercase tracking-wider text-[10px] font-medium text-[#184857]">
              India → USA
            </span>
            <span className="rounded-full bg-[#F4F7F7] border border-[#4484B5]/30 px-3 py-0.5 uppercase tracking-wider text-[10px] font-medium text-[#0A070B]">
              Singing Bowls &amp; Decor
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
