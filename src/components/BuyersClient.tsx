"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Upload,
  Download,
  ShieldCheck,
  Sparkles,
  Plus,
  Trash2,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Loader2,
  X,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import {
  BUYER_TYPES,
  EMAIL_STATUSES,
  OUTREACH_STATUSES,
  SOURCE_PLATFORMS,
  type BuyerDTO,
} from "@/lib/types";
import { BuyerTypeBadge, EmailStatusBadge, OutreachStatusBadge } from "./Badges";
import { ToastBanner, type ToastMessage } from "./Toast";

type SortKey =
  | "companyName"
  | "contactPerson"
  | "productCategory"
  | "country"
  | "emailStatus"
  | "buyerType"
  | "sourcePlatform"
  | "outreachStatus"
  | "lastFollowUpDate";

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

export function BuyersClient() {
  const [buyers, setBuyers] = useState<BuyerDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [searchQuery, setSearchQuery] = useState("");
  const [emailStatusFilter, setEmailStatusFilter] = useState("All");
  const [buyerTypeFilter, setBuyerTypeFilter] = useState("All");
  const [sourceFilter, setSourceFilter] = useState("All");
  const [outreachFilter, setOutreachFilter] = useState("All");

  const [sortKey, setSortKey] = useState<SortKey>("companyName");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [sortAnnouncement, setSortAnnouncement] = useState("");

  const [validating, setValidating] = useState(false);
  const [classifying, setClassifying] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [importReport, setImportReport] = useState<{
    filename: string;
    processed: number;
    addedCount: number;
    duplicateCount: number;
    skippedCount: number;
    duplicates: Array<{ companyName: string; email: string; reason: string }>;
  } | null>(null);

  const [toast, setToast] = useState<ToastMessage | null>(null);

  const addDialogRef = useRef<HTMLDialogElement>(null);
  const importDialogRef = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [newBuyer, setNewBuyer] = useState({
    companyName: "",
    contactPerson: "",
    title: "",
    productCategory: "Singing Bowls",
    country: "United States",
    state: "",
    city: "",
    phone: "",
    email: "",
    website: "",
    sourcePlatform: "Manual",
    notes: "",
  });
  const [addingBuyer, setAddingBuyer] = useState(false);

  function showToast(kind: ToastMessage["kind"], text: string) {
    setToast({ id: Date.now(), kind, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 5500);
  }

  const fetchBuyers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set("q", searchQuery.trim());
      if (emailStatusFilter !== "All") params.set("emailStatus", emailStatusFilter);
      if (buyerTypeFilter !== "All") params.set("buyerType", buyerTypeFilter);
      if (sourceFilter !== "All") params.set("sourcePlatform", sourceFilter);
      if (outreachFilter !== "All") params.set("outreachStatus", outreachFilter);

      const res = await fetch(`/api/buyers?${params.toString()}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load buyers");
      const data = await res.json();
      setBuyers(data.buyers || []);
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Could not load buyer list");
    } finally {
      setLoading(false);
    }
  }, [searchQuery, emailStatusFilter, buyerTypeFilter, sourceFilter, outreachFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchBuyers();
    }, 150);
    return () => clearTimeout(timer);
  }, [fetchBuyers]);

  const sortedBuyers = useMemo(() => {
    const copy = [...buyers];
    const factor = sortDir === "asc" ? 1 : -1;
    copy.sort((a, b) => {
      if (sortKey === "lastFollowUpDate") {
        const av = a.lastFollowUpDate ? new Date(a.lastFollowUpDate).getTime() : 0;
        const bv = b.lastFollowUpDate ? new Date(b.lastFollowUpDate).getTime() : 0;
        return factor * (av - bv);
      }
      const av =
        sortKey === "country"
          ? `${a.country} ${a.state} ${a.city}`
          : String(a[sortKey] || "");
      const bv =
        sortKey === "country"
          ? `${b.country} ${b.state} ${b.city}`
          : String(b[sortKey] || "");
      return factor * collator.compare(av, bv);
    });
    return copy;
  }, [buyers, sortKey, sortDir]);

  function handleSort(key: SortKey, label: string) {
    const nextDir = sortKey === key && sortDir === "asc" ? "desc" : "asc";
    setSortKey(key);
    setSortDir(nextDir);
    setSortAnnouncement(
      `Sorted by ${label}, ${nextDir === "asc" ? "ascending" : "descending"}, ${sortedBuyers.length} rows`
    );
  }

  function renderSortIcon(key: SortKey) {
    if (sortKey !== key) {
      return <ArrowUpDown className="w-3 h-3 text-[#4484B5] shrink-0" aria-hidden="true" />;
    }
    return sortDir === "asc" ? (
      <ArrowUp className="w-3 h-3 text-[#0A070B] shrink-0" aria-hidden="true" />
    ) : (
      <ArrowDown className="w-3 h-3 text-[#0A070B] shrink-0" aria-hidden="true" />
    );
  }

  const allSelected =
    sortedBuyers.length > 0 && sortedBuyers.every((b) => selectedIds.has(b.id));

  function toggleAll() {
    if (allSelected) setSelectedIds(new Set());
    else setSelectedIds(new Set(sortedBuyers.map((b) => b.id)));
  }

  function toggleOne(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleValidateEmails() {
    setValidating(true);
    try {
      const payload =
        selectedIds.size > 0 ? { buyerIds: Array.from(selectedIds) } : { onlyPending: false };
      const res = await fetch("/api/buyers/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Validation failed");
      showToast(
        "success",
        `Validated ${data.checked} email(s): ${data.validCount} Valid, ${data.invalidCount} Invalid.`
      );
      await fetchBuyers();
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Email validation failed");
    } finally {
      setValidating(false);
    }
  }

  async function handleAiClassify() {
    setClassifying(true);
    try {
      const payload =
        selectedIds.size > 0
          ? { buyerIds: Array.from(selectedIds) }
          : { onlyUnclassified: false };
      const res = await fetch("/api/buyers/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Classification failed");
      showToast(
        "success",
        `Classified ${data.classified} lead(s) via ${
          data.mode === "gemini" ? "Gemini AI" : "Smart Rule Fallback"
        }.`
      );
      await fetchBuyers();
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "AI classification failed");
    } finally {
      setClassifying(false);
    }
  }

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setImportReport(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/buyers/import", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Import failed");
      setImportReport(data);
      showToast(
        "success",
        `Imported ${data.addedCount} buyer(s) from ${data.filename}; ${data.duplicateCount} duplicate(s) skipped.`
      );
      await fetchBuyers();
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Import failed");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleExportCsv() {
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    if (emailStatusFilter !== "All") params.set("emailStatus", emailStatusFilter);
    if (buyerTypeFilter !== "All") params.set("buyerType", buyerTypeFilter);
    if (sourceFilter !== "All") params.set("sourcePlatform", sourceFilter);
    if (outreachFilter !== "All") params.set("outreachStatus", outreachFilter);
    const link = document.createElement("a");
    link.href = `/api/buyers/export?${params.toString()}`;
    link.setAttribute("download", "exportflow-buyers.csv");
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast("info", "Downloading filtered buyers CSV...");
  }

  async function handleInlineOutreachChange(id: string, outreachStatus: string) {
    try {
      const res = await fetch(`/api/buyers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outreachStatus }),
      });
      if (!res.ok) throw new Error("Failed to update status");
      const data = await res.json();
      setBuyers((prev) => prev.map((b) => (b.id === id ? data.buyer : b)));
      showToast("success", `Updated outreach status to "${outreachStatus}".`);
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Update failed");
    }
  }

  async function handleDeleteBuyer(buyer: BuyerDTO) {
    try {
      const res = await fetch(`/api/buyers/${buyer.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete buyer");
      setBuyers((prev) => prev.filter((b) => b.id !== buyer.id));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(buyer.id);
        return next;
      });
      showToast("success", `Removed "${buyer.companyName}" from database.`);
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Delete failed");
    }
  }

  async function handleAddBuyerSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAddingBuyer(true);
    try {
      const res = await fetch("/api/buyers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newBuyer),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not add buyer");
      addDialogRef.current?.close();
      setNewBuyer({
        companyName: "",
        contactPerson: "",
        title: "",
        productCategory: "Singing Bowls",
        country: "United States",
        state: "",
        city: "",
        phone: "",
        email: "",
        website: "",
        sourcePlatform: "Manual",
        notes: "",
      });
      showToast("success", "New buyer added to database.");
      await fetchBuyers();
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Failed to add buyer");
    } finally {
      setAddingBuyer(false);
    }
  }

  const selectionLabel = selectedIds.size > 0 ? ` (${selectedIds.size})` : "";

  return (
    <div className="space-y-6">
      <div role="status" aria-live="polite" className="visually-hidden">
        {sortAnnouncement}
      </div>

      {/* Action Toolbar */}
      <div className="glass-card rounded-[28px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => addDialogRef.current?.showModal()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F7F7] border-[1.5px] border-[#0A070B] px-4 py-2 text-xs font-semibold text-[#0A070B] hover:bg-[#0A070B] hover:text-[#F4F7F7] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Buyer
            </button>
            <button
              type="button"
              onClick={() => {
                setImportReport(null);
                importDialogRef.current?.showModal();
              }}
              className="inline-flex items-center gap-1.5 rounded-full glass-pill px-4 py-2 text-xs font-medium text-[#0A070B] hover:bg-[#F4F7F7] transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              Import CSV/Excel
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-full glass-pill px-4 py-2 text-xs font-medium text-[#0A070B] hover:bg-[#F4F7F7] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export CSV
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleValidateEmails}
              disabled={validating}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F7F7] border border-[#184857] px-4 py-2 text-xs font-semibold text-[#184857] hover:bg-[#184857] hover:text-[#F4F7F7] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {validating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              Validate Emails{selectionLabel}
            </button>
            <button
              type="button"
              onClick={handleAiClassify}
              disabled={classifying}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F7F7] border border-[#BD5172] px-4 py-2 text-xs font-semibold text-[#BD5172] hover:bg-[#BD5172] hover:text-[#F4F7F7] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {classifying ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              AI Classify{selectionLabel}
            </button>
          </div>
        </div>

        <search>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            <div className="sm:col-span-2 relative">
              <label htmlFor="buyer-search" className="visually-hidden">
                Search buyers
              </label>
              <Search
                className="w-4 h-4 text-[#0A070B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="buyer-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search company, contact, email, city..."
                className="w-full rounded-full border border-black/15 bg-[#F4F7F7] pl-9 pr-4 py-2 text-xs text-[#0A070B] placeholder:text-[#4484B5] min-h-[38px]"
              />
            </div>

            <select
              id="filter-email-status"
              aria-label="Filter by Email Status"
              value={emailStatusFilter}
              onChange={(e) => setEmailStatusFilter(e.target.value)}
              className="w-full rounded-full border border-black/15 bg-[#F4F7F7] px-3 py-2 text-xs text-[#0A070B] min-h-[38px]"
            >
              <option value="All">Email: All</option>
              {EMAIL_STATUSES.map((s) => (
                <option key={s} value={s}>Email: {s}</option>
              ))}
            </select>

            <select
              id="filter-buyer-type"
              aria-label="Filter by Buyer Type"
              value={buyerTypeFilter}
              onChange={(e) => setBuyerTypeFilter(e.target.value)}
              className="w-full rounded-full border border-black/15 bg-[#F4F7F7] px-3 py-2 text-xs text-[#0A070B] min-h-[38px]"
            >
              <option value="All">Type: All</option>
              {BUYER_TYPES.map((t) => (
                <option key={t} value={t}>Type: {t}</option>
              ))}
            </select>

            <select
              id="filter-source"
              aria-label="Filter by Source Platform"
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="w-full rounded-full border border-black/15 bg-[#F4F7F7] px-3 py-2 text-xs text-[#0A070B] min-h-[38px]"
            >
              <option value="All">Source: All</option>
              {SOURCE_PLATFORMS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <select
              id="filter-outreach"
              aria-label="Filter by Outreach Status"
              value={outreachFilter}
              onChange={(e) => setOutreachFilter(e.target.value)}
              className="w-full rounded-full border border-black/15 bg-[#F4F7F7] px-3 py-2 text-xs text-[#0A070B] min-h-[38px]"
            >
              <option value="All">Outreach: All</option>
              {OUTREACH_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </search>
      </div>

      {/* Buyers Table */}
      <section className="glass-card rounded-[28px] overflow-hidden">
        <div className="px-6 py-3.5 border-b border-black/[0.07] flex items-center justify-between text-xs text-[#0A070B]">
          <span>
            Showing <strong className="text-[#0A070B] tabular-nums">{sortedBuyers.length}</strong>{" "}
            buyer lead{sortedBuyers.length === 1 ? "" : "s"}
            {selectedIds.size > 0 && ` · ${selectedIds.size} selected`}
          </span>
          {(searchQuery ||
            emailStatusFilter !== "All" ||
            buyerTypeFilter !== "All" ||
            sourceFilter !== "All" ||
            outreachFilter !== "All") && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setEmailStatusFilter("All");
                setBuyerTypeFilter("All");
                setSourceFilter("All");
                setOutreachFilter("All");
              }}
              className="text-[#0A070B] font-semibold underline underline-offset-2 cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="buyers-table-caption"
          className="data-table-wrapper max-h-[66vh]"
        >
          <table className="w-full min-w-[1380px] text-left text-xs">
            <caption id="buyers-table-caption" className="visually-hidden">
              Searchable and filterable buyer database table
            </caption>
            <thead className="bg-[#E2E2E2]/95 backdrop-blur-md text-[10px] font-semibold uppercase tracking-[0.12em] text-[#0A070B]">
              <tr>
                <th scope="col" className="px-3.5 py-3.5 border-b border-black/[0.07] w-10">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    aria-label="Select all buyers"
                    className="rounded accent-[#0A070B] w-4 h-4 cursor-pointer"
                  />
                </th>
                <th
                  scope="col"
                  aria-sort={sortKey === "companyName" ? (sortDir === "asc" ? "ascending" : "descending") : undefined}
                  className="p-0 border-b border-black/[0.07] sticky left-0 bg-[#E2E2E2]/95 z-20 min-w-[215px]"
                >
                  <button
                    type="button"
                    onClick={() => handleSort("companyName", "Company Name")}
                    className="w-full flex items-center gap-1.5 px-3 py-3.5 text-left font-semibold uppercase tracking-[0.12em] hover:bg-black/[0.04] cursor-pointer"
                  >
                    Company Name {renderSortIcon("companyName")}
                  </button>
                </th>
                <th
                  scope="col"
                  aria-sort={sortKey === "contactPerson" ? (sortDir === "asc" ? "ascending" : "descending") : undefined}
                  className="p-0 border-b border-black/[0.07]"
                >
                  <button
                    type="button"
                    onClick={() => handleSort("contactPerson", "Contact Person")}
                    className="w-full flex items-center gap-1.5 px-3 py-3.5 text-left font-semibold uppercase tracking-[0.12em] hover:bg-black/[0.04] cursor-pointer"
                  >
                    Contact {renderSortIcon("contactPerson")}
                  </button>
                </th>
                <th scope="col" className="px-3 py-3.5 border-b border-black/[0.07]">Title</th>
                <th
                  scope="col"
                  aria-sort={sortKey === "productCategory" ? (sortDir === "asc" ? "ascending" : "descending") : undefined}
                  className="p-0 border-b border-black/[0.07]"
                >
                  <button
                    type="button"
                    onClick={() => handleSort("productCategory", "Category")}
                    className="w-full flex items-center gap-1.5 px-3 py-3.5 text-left font-semibold uppercase tracking-[0.12em] hover:bg-black/[0.04] cursor-pointer"
                  >
                    Category {renderSortIcon("productCategory")}
                  </button>
                </th>
                <th
                  scope="col"
                  aria-sort={sortKey === "country" ? (sortDir === "asc" ? "ascending" : "descending") : undefined}
                  className="p-0 border-b border-black/[0.07]"
                >
                  <button
                    type="button"
                    onClick={() => handleSort("country", "Location")}
                    className="w-full flex items-center gap-1.5 px-3 py-3.5 text-left font-semibold uppercase tracking-[0.12em] hover:bg-black/[0.04] cursor-pointer"
                  >
                    Location {renderSortIcon("country")}
                  </button>
                </th>
                <th scope="col" className="px-3 py-3.5 border-b border-black/[0.07]">Phone</th>
                <th scope="col" className="px-3 py-3.5 border-b border-black/[0.07]">Email</th>
                <th
                  scope="col"
                  aria-sort={sortKey === "emailStatus" ? (sortDir === "asc" ? "ascending" : "descending") : undefined}
                  className="p-0 border-b border-black/[0.07]"
                >
                  <button
                    type="button"
                    onClick={() => handleSort("emailStatus", "Email Status")}
                    className="w-full flex items-center gap-1.5 px-3 py-3.5 text-left font-semibold uppercase tracking-[0.12em] hover:bg-black/[0.04] cursor-pointer"
                  >
                    Email Status {renderSortIcon("emailStatus")}
                  </button>
                </th>
                <th
                  scope="col"
                  aria-sort={sortKey === "buyerType" ? (sortDir === "asc" ? "ascending" : "descending") : undefined}
                  className="p-0 border-b border-black/[0.07]"
                >
                  <button
                    type="button"
                    onClick={() => handleSort("buyerType", "Buyer Type")}
                    className="w-full flex items-center gap-1.5 px-3 py-3.5 text-left font-semibold uppercase tracking-[0.12em] hover:bg-black/[0.04] cursor-pointer"
                  >
                    Buyer Type {renderSortIcon("buyerType")}
                  </button>
                </th>
                <th
                  scope="col"
                  aria-sort={sortKey === "sourcePlatform" ? (sortDir === "asc" ? "ascending" : "descending") : undefined}
                  className="p-0 border-b border-black/[0.07]"
                >
                  <button
                    type="button"
                    onClick={() => handleSort("sourcePlatform", "Source Platform")}
                    className="w-full flex items-center gap-1.5 px-3 py-3.5 text-left font-semibold uppercase tracking-[0.12em] hover:bg-black/[0.04] cursor-pointer"
                  >
                    Source {renderSortIcon("sourcePlatform")}
                  </button>
                </th>
                <th
                  scope="col"
                  aria-sort={sortKey === "outreachStatus" ? (sortDir === "asc" ? "ascending" : "descending") : undefined}
                  className="p-0 border-b border-black/[0.07]"
                >
                  <button
                    type="button"
                    onClick={() => handleSort("outreachStatus", "Outreach Status")}
                    className="w-full flex items-center gap-1.5 px-3 py-3.5 text-left font-semibold uppercase tracking-[0.12em] hover:bg-black/[0.04] cursor-pointer"
                  >
                    Outreach {renderSortIcon("outreachStatus")}
                  </button>
                </th>
                <th
                  scope="col"
                  aria-sort={sortKey === "lastFollowUpDate" ? (sortDir === "asc" ? "ascending" : "descending") : undefined}
                  className="p-0 border-b border-black/[0.07]"
                >
                  <button
                    type="button"
                    onClick={() => handleSort("lastFollowUpDate", "Last Follow-Up")}
                    className="w-full flex items-center gap-1.5 px-3 py-3.5 text-left font-semibold uppercase tracking-[0.12em] hover:bg-black/[0.04] cursor-pointer"
                  >
                    Follow-Up {renderSortIcon("lastFollowUpDate")}
                  </button>
                </th>
                <th scope="col" className="px-3.5 py-3.5 border-b border-black/[0.07] text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05]">
              {loading && buyers.length === 0 ? (
                <tr>
                  <td colSpan={14} className="px-5 py-12 text-center text-[#0A070B]">
                    Loading buyers...
                  </td>
                </tr>
              ) : sortedBuyers.length === 0 ? (
                <tr>
                  <td colSpan={14} className="px-5 py-12 text-center text-[#0A070B]">
                    No buyers match your current search or filters.
                  </td>
                </tr>
              ) : (
                sortedBuyers.map((buyer) => (
                  <tr
                    key={buyer.id}
                    className={`hover:bg-white/60 transition-colors ${
                      selectedIds.has(buyer.id) ? "bg-[#F4F7F7]" : "bg-transparent"
                    }`}
                  >
                    <td className="px-3.5 py-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(buyer.id)}
                        onChange={() => toggleOne(buyer.id)}
                        aria-label={`Select ${buyer.companyName}`}
                        className="rounded accent-[#0A070B] w-4 h-4 cursor-pointer"
                      />
                    </td>
                    <th
                      scope="row"
                      className={`px-3 py-3 sticky left-0 z-10 font-medium text-[#0A070B] border-r border-black/[0.05] ${
                        selectedIds.has(buyer.id) ? "bg-[#F4F7F7]" : "bg-[#E2E2E2]/95 backdrop-blur-sm"
                      }`}
                    >
                      <div className="truncate max-w-[205px]">{buyer.companyName}</div>
                      {buyer.website && (
                        <a
                          href={buyer.website}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[10px] font-normal text-[#0A070B] hover:text-[#0A070B] underline underline-offset-2 mt-0.5"
                        >
                          {buyer.websiteDomain || "website"}
                          <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                        </a>
                      )}
                    </th>
                    <td className="px-3 py-3 text-[#0A070B] whitespace-nowrap">{buyer.contactPerson}</td>
                    <td className="px-3 py-3 text-[#0A070B] whitespace-nowrap">{buyer.title || "—"}</td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className="glass-pill rounded-full px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[#0A070B]">
                        {buyer.productCategory}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-[#0A070B] whitespace-nowrap">
                      {[buyer.city, buyer.state, buyer.country === "United States" ? "US" : buyer.country]
                        .filter(Boolean)
                        .join(", ")}
                    </td>
                    <td className="px-3 py-3 text-[#0A070B] tabular-nums whitespace-nowrap">{buyer.phone || "—"}</td>
                    <td className="px-3 py-3 font-mono text-[11px] text-[#0A070B] whitespace-nowrap">{buyer.email}</td>
                    <td className="px-3 py-3" title={buyer.emailValidationReason || undefined}>
                      <EmailStatusBadge status={buyer.emailStatus} />
                    </td>
                    <td className="px-3 py-3" title={buyer.aiRationale || undefined}>
                      <BuyerTypeBadge type={buyer.buyerType} />
                      {buyer.aiConfidence != null && (
                        <span className="block text-[10px] text-[#184857] mt-0.5 tabular-nums">
                          {Math.round(buyer.aiConfidence * 100)}% conf.
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-[#0A070B] whitespace-nowrap">{buyer.sourcePlatform}</td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <label htmlFor={`status-${buyer.id}`} className="visually-hidden">
                        Outreach status for {buyer.companyName}
                      </label>
                      <select
                        id={`status-${buyer.id}`}
                        value={buyer.outreachStatus}
                        onChange={(e) => handleInlineOutreachChange(buyer.id, e.target.value)}
                        className="rounded-full border border-black/15 bg-[#F4F7F7] px-2.5 py-1 text-[11px] font-medium text-[#0A070B] cursor-pointer"
                      >
                        {OUTREACH_STATUSES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                      <span className="sr-only">
                        <OutreachStatusBadge status={buyer.outreachStatus} />
                      </span>
                    </td>
                    <td className="px-3 py-3 text-[#0A070B] tabular-nums whitespace-nowrap">
                      {buyer.lastFollowUpDate
                        ? new Intl.DateTimeFormat("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          }).format(new Date(buyer.lastFollowUpDate))
                        : "—"}
                    </td>
                    <td className="px-3.5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteBuyer(buyer)}
                        aria-label={`Delete ${buyer.companyName}`}
                        className="p-1.5 rounded-full text-[#184857] hover:text-[#BD5172] hover:bg-[#f7e4ea] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Import CSV / Excel Dialog */}
      <dialog
        ref={importDialogRef}
        aria-labelledby="import-dialog-title"
        className="rounded-[28px] border border-black/10 bg-[#E2E2E2] p-0 shadow-2xl max-w-lg w-[92vw] m-auto backdrop:bg-[#0A070B]/35 backdrop:backdrop-blur-xs"
      >
        <div className="px-6 py-4 border-b border-black/[0.08] flex items-center justify-between">
          <h2 id="import-dialog-title" className="font-editorial text-2xl font-medium text-[#0A070B]">
            Import Buyers
          </h2>
          <button
            type="button"
            onClick={() => importDialogRef.current?.close()}
            aria-label="Close import dialog"
            className="p-1.5 rounded-full text-[#0A070B] hover:bg-black/5 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <p className="text-xs text-[#0A070B] leading-relaxed">
            Upload a <strong>.csv</strong>, <strong>.xlsx</strong>, or <strong>.xls</strong> file. ExportFlow maps headers automatically and skips duplicate emails or website domains.
          </p>

          <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-black/20 bg-white/60 hover:bg-white/85 px-6 py-8 text-center cursor-pointer transition-colors">
            <Upload className="w-6 h-6 text-[#0A070B] mb-2" aria-hidden="true" />
            <span className="text-sm font-medium text-[#0A070B]">
              {uploading ? "Processing file..." : "Choose CSV or Excel file"}
            </span>
            <span className="text-[11px] text-[#0A070B] mt-1">Up to 5 MB · Max 1,000 rows</span>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              disabled={uploading}
              onChange={handleImportFile}
              className="visually-hidden"
            />
          </label>

          {importReport && (
            <div className="rounded-2xl border border-black/10 bg-[#F4F7F7] p-4 space-y-2 text-xs">
              <div className="font-semibold text-[#0A070B] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#184857]" aria-hidden="true" />
                Summary: {importReport.filename}
              </div>
              <div className="flex flex-wrap gap-3 text-[#0A070B]">
                <span>Processed: <strong>{importReport.processed}</strong></span>
                <span className="text-[#184857]">Added: <strong>{importReport.addedCount}</strong></span>
                <span className="text-[#BD5172]">Duplicates Skipped: <strong>{importReport.duplicateCount}</strong></span>
              </div>
              {importReport.duplicates.length > 0 && (
                <div className="mt-2 pt-2 border-t border-black/10 max-h-28 overflow-y-auto space-y-1">
                  {importReport.duplicates.map((d, i) => (
                    <div key={i} className="flex items-center gap-1.5 text-[#BD5172]">
                      <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{d.companyName} ({d.email}) — {d.reason}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </dialog>

      {/* Add Buyer Dialog */}
      <dialog
        ref={addDialogRef}
        aria-labelledby="add-buyer-title"
        className="rounded-[28px] border border-black/10 bg-[#E2E2E2] p-0 shadow-2xl max-w-xl w-[92vw] m-auto backdrop:bg-[#0A070B]/35 backdrop:backdrop-blur-xs"
      >
        <div className="px-6 py-4 border-b border-black/[0.08] flex items-center justify-between">
          <h2 id="add-buyer-title" className="font-editorial text-2xl font-medium text-[#0A070B]">
            Add Buyer Lead
          </h2>
          <button
            type="button"
            onClick={() => addDialogRef.current?.close()}
            aria-label="Close add buyer dialog"
            className="p-1.5 rounded-full text-[#0A070B] hover:bg-black/5 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={handleAddBuyerSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { id: "nb-company", label: "Company Name *", key: "companyName", req: true },
              { id: "nb-email", label: "Email *", key: "email", type: "email", req: true },
              { id: "nb-contact", label: "Contact Person", key: "contactPerson" },
              { id: "nb-title", label: "Title / Role", key: "title" },
              { id: "nb-cat", label: "Product Category", key: "productCategory" },
              { id: "nb-phone", label: "Phone", key: "phone", type: "tel" },
              { id: "nb-country", label: "Country", key: "country" },
              { id: "nb-state", label: "State", key: "state" },
              { id: "nb-city", label: "City", key: "city" },
              { id: "nb-website", label: "Website", key: "website", ph: "https://example.com" },
            ].map((f) => (
              <div key={f.id}>
                <label htmlFor={f.id} className="block text-[10px] uppercase tracking-[0.1em] font-semibold text-[#0A070B] mb-1">
                  {f.label}
                </label>
                <input
                  id={f.id}
                  type={f.type || "text"}
                  required={f.req}
                  placeholder={f.ph}
                  value={newBuyer[f.key as keyof typeof newBuyer]}
                  onChange={(e) => setNewBuyer({ ...newBuyer, [f.key]: e.target.value })}
                  className="w-full rounded-xl border border-black/15 bg-[#F4F7F7] px-3 py-2 text-sm text-[#0A070B]"
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-black/[0.08]">
            <button
              type="button"
              onClick={() => addDialogRef.current?.close()}
              className="rounded-full glass-pill px-4 py-2 text-xs font-medium text-[#0A070B] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={addingBuyer}
              className="rounded-full bg-[#F4F7F7] border-[1.5px] border-[#0A070B] px-5 py-2 text-xs font-semibold text-[#0A070B] hover:bg-[#0A070B] hover:text-[#F4F7F7] disabled:opacity-60 cursor-pointer"
            >
              {addingBuyer ? "Saving..." : "Save Buyer"}
            </button>
          </div>
        </form>
      </dialog>

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
