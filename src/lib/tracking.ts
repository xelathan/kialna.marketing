export const SHIPPING_CARRIERS = [
  "DHL Express",
  "FedEx",
  "UPS",
  "USPS",
  "EMS Vietnam",
  "VNPost",
  "Vietnam Airlines Cargo",
  "Other",
] as const;

export type ShippingCarrier = (typeof SHIPPING_CARRIERS)[number];

const CARRIER_URL_BUILDERS: Record<string, (trackingNumber: string) => string> = {
  "dhl express": (num) =>
    `https://www.dhl.com/en/express/tracking.html?AWB=${encodeURIComponent(num)}`,
  dhl: (num) =>
    `https://www.dhl.com/en/express/tracking.html?AWB=${encodeURIComponent(num)}`,
  fedex: (num) =>
    `https://www.fedex.com/fedextrack/?trknbr=${encodeURIComponent(num)}`,
  ups: (num) =>
    `https://www.ups.com/track?tracknum=${encodeURIComponent(num)}`,
  usps: (num) =>
    `https://tools.usps.com/go/TrackConfirmAction?tLabels=${encodeURIComponent(num)}`,
  "ems vietnam": (num) =>
    `https://ems.com.vn/tra-cuu/tra-cuu-buu-gui?code=${encodeURIComponent(num)}`,
  ems: (num) =>
    `https://ems.com.vn/tra-cuu/tra-cuu-buu-gui?code=${encodeURIComponent(num)}`,
  vnpost: (num) =>
    `https://vietnampost.vn/vi/dinh-vi/buu-pham?key=${encodeURIComponent(num)}`,
};

export function isPresetCarrier(carrier?: string | null): boolean {
  if (!carrier) return false;
  return (SHIPPING_CARRIERS as readonly string[]).includes(carrier) && carrier !== "Other";
}

export function sanitizeTrackingUrl(url?: string | null): string | null {
  const trimmed = url?.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function getTrackingLink(
  carrier?: string | null,
  trackingNumber?: string | null,
  customUrl?: string | null
): string | null {
  const safeCustom = sanitizeTrackingUrl(customUrl);
  if (safeCustom) return safeCustom;

  const trimmedNumber = trackingNumber?.trim();
  if (!trimmedNumber) return null;

  const key = (carrier || "").trim().toLowerCase();
  const builder = CARRIER_URL_BUILDERS[key];
  if (builder) {
    return builder(trimmedNumber);
  }

  return `https://t.17track.net/en#nums=${encodeURIComponent(trimmedNumber)}`;
}

export function hasTrackingInfo(order?: {
  trackingNumber?: string | null;
  trackingUrl?: string | null;
} | null): boolean {
  if (!order) return false;
  return Boolean(order.trackingNumber?.trim() || sanitizeTrackingUrl(order.trackingUrl));
}
