"use client";

import { useState, useTransition } from "react";
import { switchRole } from "@/app/actions/auth";
import { ArrowRight, Loader2 } from "lucide-react";

type PersonaKey = "buyer" | "seller" | "admin";

interface PersonaDetail {
  key: PersonaKey;
  tabLabel: string;
  title: string;
  summary: string;
  capabilities: string[];
  actionLabel: string;
  previewRows: { label: string; value: string }[];
}

const PERSONAS: PersonaDetail[] = [
  {
    key: "buyer",
    tabLabel: "Global buyer",
    title: "Shop directly from Vietnamese makers with clear landed pricing",
    summary:
      "Browse small-batch coffee, ceramics, teas, and textiles with automatic VND to USD conversion, weight-based air export calculation, and Stripe checkout.",
    capabilities: [
      "Transparent breakdown of product base price, Saigon Hub packaging, and international air freight",
      "Real-time parcel tracking from workshop pickup through U.S. customs clearance",
      "Instant English and Vietnamese storefront toggle for bilingual households",
    ],
    actionLabel: "Launch buyer storefront",
    previewRows: [
      { label: "Currency view", value: "USD & VND live conversion" },
      { label: "Checkout", value: "Stripe card & itemized freight" },
      { label: "Origin", value: "Verified Vietnamese workshops" },
    ],
  },
  {
    key: "seller",
    tabLabel: "Vietnamese seller",
    title: "List local inventory in VND and reach buyers across the U.S.",
    summary:
      "Manage product catalogs with multi-photo galleries, video previews, and flexible weight units while Kialna handles international customs and air delivery.",
    capabilities: [
      "Price goods natively in VND or USD with automatic buyer-side exchange rates",
      "Upload up to six photographs and one product video per listing",
      "Receive local VietQR payouts once parcels clear Saigon Hub inspection",
    ],
    actionLabel: "Launch seller studio",
    previewRows: [
      { label: "Listing units", value: "g, kg, oz, lb, and ml" },
      { label: "Payout method", value: "Local bank & VietQR" },
      { label: "Export handoff", value: "Single drop-off to Saigon Hub" },
    ],
  },
  {
    key: "admin",
    tabLabel: "Saigon Hub",
    title: "Inspect, pack, and dispatch every export parcel from one console",
    summary:
      "Coordinate six-stage quality inspection, protective export crating, international airway bills, and platform fee schedules across all active orders.",
    capabilities: [
      "Verify workshop items on arrival before protective ceramic and food-grade packing",
      "Advance orders across intake, inspection, customs clearance, and air transit",
      "Configure shipping rates per kilogram and packaging fees centrally",
    ],
    actionLabel: "Launch Saigon Hub console",
    previewRows: [
      { label: "Fulfillment hub", value: "Ho Chi Minh City export desk" },
      { label: "Inspection flow", value: "Six-stage verification" },
      { label: "Transit", value: "Expedited air freight worldwide" },
    ],
  },
];

export default function LandingInteractive() {
  const [selected, setSelected] = useState<PersonaKey>("buyer");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  const active = PERSONAS.find((p) => p.key === selected) ?? PERSONAS[0];

  const handleLaunchDemo = (role: PersonaKey) => {
    setError("");
    startTransition(async () => {
      const res = await switchRole(role);
      if (res.success) {
        window.location.href = "/";
      } else {
        setError(res.error || "Unable to start demo session.");
      }
    });
  };

  return (
    <div className="flex flex-col gap-10">
      {/* Connected segmented role switcher (non-button cluster control) */}
      <div
        role="tablist"
        aria-label="Marketplace workspaces"
        className="inline-grid grid-cols-3 bg-surface-soft p-1.5 rounded-full border border-border-light w-full sm:w-auto self-start"
      >
        {PERSONAS.map((persona) => {
          const isSelected = persona.key === selected;
          return (
            <button
              key={persona.key}
              role="tab"
              type="button"
              aria-selected={isSelected}
              onClick={() => setSelected(persona.key)}
              className={`px-4 sm:px-6 py-2.5 rounded-full type-sm font-semibold transition-[background-color,color,box-shadow] duration-200 cursor-pointer whitespace-nowrap ${
                isSelected
                  ? "bg-ink text-white shadow-[0_2px_8px_rgba(7,33,48,0.18)]"
                  : "text-text-secondary hover:text-ink"
              }`}
            >
              {persona.tabLabel}
            </button>
          );
        })}
      </div>

      {/* Asymmetric detail surface */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start border-t border-border-light pt-10">
        <div className="lg:col-span-7 flex flex-col gap-6">
          <h3 className="font-display text-ink font-bold type-body tracking-[-0.015em]">
            {active.title}
          </h3>
          <p className="type-body text-text-secondary max-w-[62ch]">
            {active.summary}
          </p>
          <ul className="flex flex-col gap-3 border-t border-border-light pt-6 max-w-[62ch]">
            {active.capabilities.map((item) => (
              <li
                key={item}
                className="type-body text-text-primary flex items-start gap-3"
              >
                <span
                  aria-hidden="true"
                  className="mt-2.5 h-1.5 w-1.5 rounded-full bg-brand-primary shrink-0"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          {error && (
            <p className="type-sm text-rose-700 font-medium">{error}</p>
          )}

          <div className="pt-2 flex flex-wrap items-center gap-6">
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleLaunchDemo(active.key)}
              className="btn-primary"
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <span>{active.actionLabel}</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
            <span className="type-sm text-text-secondary tabular-nums">
              Sandbox password: <strong className="text-ink font-semibold">password123</strong>
            </span>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-border-light rounded-[20px] p-6 sm:p-8 flex flex-col divide-y divide-border-light">
          {active.previewRows.map((row) => (
            <div
              key={row.label}
              className="py-4 first:pt-0 last:pb-0 flex flex-col gap-1"
            >
              <span className="type-sm text-text-secondary font-medium">
                {row.label}
              </span>
              <span className="type-body text-ink font-semibold">
                {row.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
