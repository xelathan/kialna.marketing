"use client";

import { useEffect } from "react";
import { AlertTriangle, Ban, CheckCircle2, RefreshCw, Trash2, X } from "lucide-react";

export interface ConfirmDialogProps {
  open: boolean;
  variant: "danger" | "warning" | "success";
  title: string;
  description: string;
  warningNote?: string;
  confirmLabel: string;
  cancelLabel: string;
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  variant,
  title,
  description,
  warningNote,
  confirmLabel,
  cancelLabel,
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isLoading) {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, isLoading, onCancel]);

  if (!open) return null;

  const iconBg =
    variant === "danger"
      ? "bg-red-50 text-red-600 border-red-200"
      : variant === "warning"
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : "bg-emerald-50 text-emerald-700 border-emerald-200";

  const confirmBtnClass =
    variant === "danger"
      ? "bg-red-600 hover:bg-red-700 text-white shadow-sm shadow-red-600/20"
      : variant === "warning"
      ? "bg-amber-600 hover:bg-amber-700 text-white shadow-sm shadow-amber-600/20"
      : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/20";

  const Icon =
    variant === "danger"
      ? Trash2
      : variant === "warning"
      ? Ban
      : CheckCircle2;

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-[4px] flex items-center justify-center p-4 animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={() => {
        if (!isLoading) onCancel();
      }}
    >
      <div
        className="bg-white w-full max-w-md rounded-[28px] border border-border-light shadow-2xl p-6 flex flex-col gap-5 animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div
              className={`h-11 w-11 rounded-2xl border flex items-center justify-center shrink-0 ${iconBg}`}
            >
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <h3 id="confirm-dialog-title" className="text-base font-bold text-ink leading-snug">
                {title}
              </h3>
              <p className="text-xs text-text-secondary mt-1.5 leading-relaxed">
                {description}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isLoading}
            onClick={onCancel}
            className="p-1.5 rounded-full text-text-secondary hover:text-ink hover:bg-surface-soft transition-colors cursor-pointer disabled:opacity-50"
            aria-label="Close confirmation dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {variant === "danger" && (
          <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-red-50/80 border border-red-200 text-[11px] font-semibold text-red-700">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{warningNote || "This action is permanent and cannot be undone."}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            disabled={isLoading}
            onClick={onCancel}
            className="px-4 py-2 rounded-full bg-surface-soft hover:bg-zinc-200/80 text-ink text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={onConfirm}
            className={`px-5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 ${confirmBtnClass}`}
          >
            {isLoading && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
