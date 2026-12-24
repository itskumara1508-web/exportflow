import React from "react";
import {
  CheckCircle2,
  AlertCircle,
  Clock,
  ShieldAlert,
  Building2,
  Store,
  User,
  Package,
  Send,
  PhoneCall,
  MessageSquareText,
  HelpCircle,
  Sparkles,
} from "lucide-react";

export function EmailStatusBadge({ status }: { status: string }) {
  if (status === "Valid") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#184857]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#184857] ring-1 ring-inset ring-[#184857]/25 whitespace-nowrap">
        <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
        Valid
      </span>
    );
  }
  if (status === "Invalid") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#BD5172]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#8f2d4c] ring-1 ring-inset ring-[#BD5172]/35 whitespace-nowrap">
        <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
        Invalid
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#F4F7F7] px-2.5 py-0.5 text-[11px] font-medium text-[#0A070B]/75 ring-1 ring-inset ring-[#0A070B]/15 whitespace-nowrap">
      <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
      Pending
    </span>
  );
}

export function BuyerTypeBadge({ type }: { type: string }) {
  switch (type) {
    case "B2B Buyer":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#F4F7F7] px-2.5 py-0.5 text-[11px] font-medium text-[#0A070B] ring-1 ring-inset ring-[#0A070B]/20 whitespace-nowrap">
          <Building2 className="w-3 h-3 shrink-0 text-[#184857]" aria-hidden="true" />
          B2B Buyer
        </span>
      );
    case "Wholesaler":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#4484B5]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#1c4b6e] ring-1 ring-inset ring-[#4484B5]/30 whitespace-nowrap">
          <Package className="w-3 h-3 shrink-0" aria-hidden="true" />
          Wholesaler
        </span>
      );
    case "Retailer":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#184857]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#184857] ring-1 ring-inset ring-[#184857]/20 whitespace-nowrap">
          <Store className="w-3 h-3 shrink-0" aria-hidden="true" />
          Retailer
        </span>
      );
    case "Individual":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#0A070B]/[0.06] px-2.5 py-0.5 text-[11px] font-medium text-[#0A070B]/70 ring-1 ring-inset ring-[#0A070B]/15 whitespace-nowrap">
          <User className="w-3 h-3 shrink-0" aria-hidden="true" />
          Individual
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#BD5172]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#8f2d4c] ring-1 ring-inset ring-[#BD5172]/25 whitespace-nowrap">
          <HelpCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
          Unclassified
        </span>
      );
  }
}

export function OutreachStatusBadge({ status }: { status: string }) {
  switch (status) {
    case "Qualified":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#184857]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#184857] ring-1 ring-inset ring-[#184857]/25 whitespace-nowrap">
          <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
          Qualified
        </span>
      );
    case "Replied":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#4484B5]/18 px-2.5 py-0.5 text-[11px] font-medium text-[#1c4b6e] ring-1 ring-inset ring-[#4484B5]/35 whitespace-nowrap">
          <MessageSquareText className="w-3 h-3 shrink-0" aria-hidden="true" />
          Replied
        </span>
      );
    case "Email Sent":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#4484B5]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#275c85] ring-1 ring-inset ring-[#4484B5]/25 whitespace-nowrap">
          <Send className="w-3 h-3 shrink-0" aria-hidden="true" />
          Email Sent
        </span>
      );
    case "Cold Called":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#BD5172]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#8f2d4c] ring-1 ring-inset ring-[#BD5172]/25 whitespace-nowrap">
          <PhoneCall className="w-3 h-3 shrink-0" aria-hidden="true" />
          Cold Called
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#F4F7F7] px-2.5 py-0.5 text-[11px] font-medium text-[#0A070B]/70 ring-1 ring-inset ring-[#0A070B]/15 whitespace-nowrap">
          Not Contacted
        </span>
      );
  }
}

export function ActivityStatusBadge({ status }: { status: string }) {
  if (status === "Sent" || status === "Live") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#184857]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#184857] ring-1 ring-inset ring-[#184857]/25 whitespace-nowrap">
        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
        {status}
      </span>
    );
  }
  if (status === "Duplicate" || status === "Failed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#BD5172]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#8f2d4c] ring-1 ring-inset ring-[#BD5172]/35 whitespace-nowrap">
        <ShieldAlert className="w-3 h-3" aria-hidden="true" />
        {status}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#4484B5]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#1c4b6e] ring-1 ring-inset ring-[#4484B5]/30 whitespace-nowrap">
      <Clock className="w-3 h-3" aria-hidden="true" />
      {status}
    </span>
  );
}
