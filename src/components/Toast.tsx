"use client";

import React from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

export interface ToastMessage {
  id: number;
  kind: "success" | "error" | "info";
  text: string;
}

export function ToastBanner({
  toast,
  onDismiss,
}: {
  toast: ToastMessage | null;
  onDismiss: () => void;
}) {
  if (!toast) return null;

  const styles =
    toast.kind === "success"
      ? "bg-[#F4F7F7] border-[#184857]/35 text-[#184857]"
      : toast.kind === "error"
      ? "bg-[#F4F7F7] border-[#BD5172]/45 text-[#8f2d4c]"
      : "bg-[#F4F7F7] border-[#4484B5]/35 text-[#0A070B]";

  const Icon =
    toast.kind === "success"
      ? CheckCircle2
      : toast.kind === "error"
      ? AlertCircle
      : Info;

  return (
    <div
      role={toast.kind === "error" ? "alert" : "status"}
      aria-live={toast.kind === "error" ? "assertive" : "polite"}
      className={`fixed bottom-5 right-5 z-50 max-w-md flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs font-medium shadow-xl ${styles}`}
    >
      <Icon className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
      <span className="leading-snug text-[#0A070B]">{toast.text}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="ml-2 p-0.5 rounded-full hover:bg-black/5 text-[#0A070B] cursor-pointer"
      >
        <X className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
