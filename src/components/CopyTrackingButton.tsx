"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";

let lastAnnouncement = "";

function legacyCopy(text: string): boolean {
  const previousFocus = document.activeElement as HTMLElement | null;
  const field = Object.assign(document.createElement("textarea"), { value: text });
  field.setAttribute("readonly", "");
  field.style.cssText = "position:fixed;inset-block-start:0;opacity:0";
  document.body.append(field);
  field.select();
  try {
    return document.execCommand("copy");
  } finally {
    field.remove();
    previousFocus?.focus?.({ preventScroll: true });
  }
}

interface CopyTrackingButtonProps {
  value: string;
  isVi?: boolean;
}

export default function CopyTrackingButton({
  value,
  isVi = false,
}: CopyTrackingButtonProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const [announcement, setAnnouncement] = useState<string>("");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    const text = value.trim();
    if (!text) return;

    let ok = true;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      ok = legacyCopy(text);
    }

    if (timerRef.current) clearTimeout(timerRef.current);
    setStatus(ok ? "copied" : "failed");

    let msg = ok
      ? isVi
        ? "Đã chép"
        : "Copied"
      : isVi
      ? "Lỗi sao chép"
      : "Copy failed";
    if (msg === lastAnnouncement) {
      msg += "\u00A0";
    }
    lastAnnouncement = msg;
    setAnnouncement("");
    requestAnimationFrame(() => setAnnouncement(msg));

    timerRef.current = setTimeout(() => {
      setStatus("idle");
      setAnnouncement("");
    }, 2000);
  };

  const label = isVi
    ? `Sao chép mã vận đơn ${value}`
    : `Copy tracking number ${value}`;

  return (
    <span className="inline-flex items-center gap-1.5 relative">
      <button
        type="button"
        onClick={handleCopy}
        aria-label={label}
        title={label}
        data-copied={status === "copied" ? "" : undefined}
        data-failed={status === "failed" ? "" : undefined}
        className={`inline-flex items-center justify-center min-w-[28px] min-h-[28px] px-2 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
          status === "copied"
            ? "bg-emerald-50 border-emerald-300 text-emerald-700"
            : status === "failed"
            ? "bg-red-50 border-red-300 text-red-600"
            : "bg-white border-border-light text-text-secondary hover:text-ink hover:border-border-hairline"
        }`}
      >
        {status === "copied" ? (
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>
      <span
        role="status"
        className={`text-[11px] font-semibold transition-opacity duration-150 ${
          status === "copied"
            ? "opacity-100 text-emerald-700"
            : status === "failed"
            ? "opacity-100 text-red-600"
            : "opacity-0 pointer-events-none select-none"
        }`}
      >
        {announcement}
      </span>
    </span>
  );
}
