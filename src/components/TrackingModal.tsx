"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  SHIPPING_CARRIERS,
  getTrackingLink,
  isPresetCarrier,
} from "@/lib/tracking";
import type { Language } from "./LanguageSwitcher";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Link2,
  PackageCheck,
  RefreshCw,
  Truck,
  X,
} from "lucide-react";

export interface TrackingModalOrder {
  id: string;
  status: string;
  buyer?: { name?: string | null; address?: string | null } | null;
  trackingCarrier?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
}

export interface TrackingModalProps {
  order: TrackingModalOrder | null;
  mode: "dispatch" | "edit";
  lang: Language;
  isSubmitting?: boolean;
  onClose: () => void;
  onSaveTracking: (payload: {
    orderId: string;
    trackingCarrier: string;
    trackingNumber: string;
    trackingUrl?: string;
    markAsShipped: boolean;
  }) => Promise<{ success: boolean; error?: string }>;
  onSkipTrackingDispatch?: (orderId: string) => Promise<void>;
}

function TrackingModalContent({
  order,
  mode,
  lang,
  isSubmitting = false,
  onClose,
  onSaveTracking,
  onSkipTrackingDispatch,
}: Omit<TrackingModalProps, "order"> & { order: TrackingModalOrder }) {
  const isVi = lang === "vi";
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();

  const existingCarrier = order.trackingCarrier?.trim() || "";
  const hasPreset = isPresetCarrier(existingCarrier);

  const [selectedCarrier, setSelectedCarrier] = useState<string>(
    !existingCarrier ? "DHL Express" : hasPreset ? existingCarrier : "Other"
  );
  const [customCarrier, setCustomCarrier] = useState<string>(
    existingCarrier && !hasPreset ? existingCarrier : ""
  );
  const [trackingNumber, setTrackingNumber] = useState<string>(order.trackingNumber || "");
  const [trackingUrl, setTrackingUrl] = useState<string>(order.trackingUrl || "");
  const [error, setError] = useState<string>("");

  // Open the native top-layer modal dialog on mount
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  // Fallback click-outside light dismiss for browsers without `closedBy` support
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if ("closedBy" in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e) && !isSubmitting) {
        dialog.close();
      }
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, [isSubmitting]);

  const resolvedCarrier =
    selectedCarrier === "Other" ? customCarrier.trim() : selectedCarrier;
  const previewLink = getTrackingLink(resolvedCarrier, trackingNumber, trackingUrl);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!resolvedCarrier) {
      setError(
        isVi
          ? "Vui lòng chọn hoặc nhập tên đơn vị vận chuyển."
          : "Please select or enter a shipping carrier."
      );
      return;
    }

    if (!trackingNumber.trim()) {
      setError(
        isVi
          ? "Vui lòng nhập mã vận đơn (Tracking Number)."
          : "Please enter a tracking number."
      );
      return;
    }

    const res = await onSaveTracking({
      orderId: order.id,
      trackingCarrier: resolvedCarrier,
      trackingNumber: trackingNumber.trim(),
      trackingUrl: trackingUrl.trim() || undefined,
      markAsShipped: mode === "dispatch",
    });

    if (res.success) {
      onClose();
    } else {
      setError(
        res.error ||
          (isVi ? "Không thể lưu thông tin vận đơn." : "Failed to save tracking information.")
      );
    }
  };

  const hasExistingTracking = Boolean(order.trackingNumber?.trim());

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: isSubmitting ? "none" : "any" } as Record<string, string>)}
      onCancel={(e) => {
        if (isSubmitting) {
          e.preventDefault();
        }
      }}
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = "";
        }
        onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-[28px] bg-white p-0 text-text-primary shadow-2xl border border-border-light overflow-hidden"
    >
      {/* Header */}
      <div className="px-6 py-5 border-b border-border-light flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-2xl bg-sky-50 border border-sky-200 text-brand-primary flex items-center justify-center shrink-0">
            <Truck className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-semibold text-text-secondary uppercase tracking-wider">
              {isVi ? "ĐƠN HÀNG" : "ORDER"} #{order.id.substring(0, 8).toUpperCase()}
              {order.buyer?.name ? ` • ${order.buyer.name}` : ""}
            </span>
            <h1 id={titleId} className="text-base font-bold text-ink leading-snug mt-0.5">
              {mode === "dispatch"
                ? isVi
                  ? "Xuất kho & Nhập Mã Vận đơn"
                  : "Dispatch Shipment & Add Tracking"
                : hasExistingTracking
                ? isVi
                  ? "Cập nhật Thông tin Theo dõi"
                  : "Update Shipment Tracking"
                : isVi
                ? "Thêm Thông tin Theo dõi"
                : "Add Shipment Tracking"}
            </h1>
          </div>
        </div>

        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => dialogRef.current?.close()}
          className="p-1.5 rounded-full text-text-secondary hover:text-ink hover:bg-surface-soft transition-colors cursor-pointer disabled:opacity-50"
          aria-label={isVi ? "Đóng hộp thoại" : "Close dialog"}
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
        <p className="text-xs text-text-secondary leading-relaxed">
          {isVi
            ? "Thông tin hãng vận chuyển và mã vận đơn sẽ hiển thị ngay trong danh sách Đơn hàng của người mua để họ dễ dàng theo dõi kiện hàng."
            : "Carrier and tracking details will immediately appear on the buyer's order list so they can track their shipment."}
        </p>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-2xl text-xs font-semibold text-red-600 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Carrier Select */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${titleId}-carrier`} className="text-xs font-bold text-ink">
            {isVi ? "Đơn vị vận chuyển *" : "Shipping Carrier *"}
          </label>
          <select
            id={`${titleId}-carrier`}
            value={selectedCarrier}
            onChange={(e) => setSelectedCarrier(e.target.value)}
            disabled={isSubmitting}
            className="input-primary w-full text-xs cursor-pointer"
          >
            {SHIPPING_CARRIERS.map((carrier) => (
              <option key={carrier} value={carrier}>
                {carrier === "Other"
                  ? isVi
                    ? "Khác (nhập tên hãng)"
                    : "Other (custom carrier)"
                  : carrier}
              </option>
            ))}
          </select>
        </div>

        {/* Custom Carrier Name when "Other" is selected */}
        {selectedCarrier === "Other" && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${titleId}-custom-carrier`} className="text-xs font-bold text-ink">
              {isVi ? "Tên đơn vị vận chuyển *" : "Custom Carrier Name *"}
            </label>
            <input
              id={`${titleId}-custom-carrier`}
              type="text"
              required
              value={customCarrier}
              onChange={(e) => setCustomCarrier(e.target.value)}
              disabled={isSubmitting}
              placeholder={isVi ? "VD: Kerry Express, SF Express..." : "e.g. SF Express, Aramex..."}
              className="input-primary w-full text-xs"
            />
          </div>
        )}

        {/* Tracking Number */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${titleId}-number`} className="text-xs font-bold text-ink">
            {isVi ? "Mã vận đơn (Tracking Number) *" : "Tracking Number *"}
          </label>
          <input
            id={`${titleId}-number`}
            type="text"
            autoFocus
            required
            value={trackingNumber}
            onChange={(e) => setTrackingNumber(e.target.value)}
            disabled={isSubmitting}
            placeholder={
              isVi ? "VD: JD0146000037589012 hoặc 1Z999AA10123456784" : "e.g. JD0146000037589012"
            }
            className="input-primary w-full text-xs font-mono"
          />
        </div>

        {/* Optional Custom Tracking URL */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={`${titleId}-url`}
            className="text-xs font-bold text-ink flex items-center gap-1.5"
          >
            <Link2 className="h-3.5 w-3.5 text-text-secondary" />
            <span>
              {isVi ? "Link tra cứu trực tiếp (tùy chọn)" : "Direct Tracking URL (optional)"}
            </span>
          </label>
          <input
            id={`${titleId}-url`}
            type="url"
            value={trackingUrl}
            onChange={(e) => setTrackingUrl(e.target.value)}
            disabled={isSubmitting}
            placeholder="https://..."
            className="input-primary w-full text-xs"
          />
          {previewLink ? (
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-surface-soft border border-border-light text-[11px] text-text-secondary">
              <span className="truncate">
                {isVi ? "Link người mua sẽ mở:" : "Buyer tracking link:"}{" "}
                <span className="font-mono text-ink">{previewLink}</span>
              </span>
              <a
                href={previewLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-brand-primary hover:underline shrink-0"
              >
                <span>{isVi ? "Mở thử" : "Test"}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ) : (
            <span className="text-[11px] text-text-secondary">
              {isVi
                ? "Để trống để tự động tạo liên kết tra cứu theo đơn vị vận chuyển đã chọn."
                : "Leave blank to automatically generate a carrier tracking link from the tracking number."}
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2.5 pt-2 border-t border-border-light">
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => dialogRef.current?.close()}
              className="btn-secondary rounded-full px-5 py-2 min-h-[42px] text-xs font-bold cursor-pointer"
            >
              {isVi ? "Hủy" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary rounded-full px-6 py-2 min-h-[42px] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {isSubmitting ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : mode === "dispatch" ? (
                <PackageCheck className="h-4 w-4" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              <span>
                {mode === "dispatch"
                  ? isVi
                    ? "Xuất kho & Lưu Vận đơn"
                    : "Mark Shipped & Save Tracking"
                  : isVi
                  ? "Lưu Thông tin Theo dõi"
                  : "Save Tracking Info"}
              </span>
            </button>
          </div>

          {mode === "dispatch" && onSkipTrackingDispatch && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={async () => {
                await onSkipTrackingDispatch(order.id);
                onClose();
              }}
              className="text-[11px] font-semibold text-text-secondary hover:text-ink underline underline-offset-2 self-end cursor-pointer disabled:opacity-50"
            >
              {isVi
                ? "Chuyển sang Đang vận chuyển trước (cập nhật mã vận đơn sau)"
                : "Mark as Shipped without tracking for now"}
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}

export default function TrackingModal(props: TrackingModalProps) {
  if (!props.order) return null;

  const modalKey = `${props.order.id}-${props.mode}-${props.order.trackingCarrier || ""}-${props.order.trackingNumber || ""}-${props.order.trackingUrl || ""}`;

  return <TrackingModalContent key={modalKey} {...props} order={props.order} />;
}
