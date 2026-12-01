export type WeightUnit = "g" | "kg" | "ml" | "oz" | "lb";

export interface WeightUnitConfig {
  unit: WeightUnit;
  shortLabel: string;
  labelEn: string;
  labelVi: string;
  toKgFactor: number;
  maxDecimals: number;
  placeholder: string;
  presets: number[];
}

export const MAX_PARCEL_WEIGHT_KG = 50;

export const WEIGHT_UNITS: Record<WeightUnit, WeightUnitConfig> = {
  g: {
    unit: "g",
    shortLabel: "g",
    labelEn: "Grams (g)",
    labelVi: "Gam (g)",
    toKgFactor: 0.001,
    maxDecimals: 1,
    placeholder: "250",
    presets: [100, 250, 500, 1000],
  },
  kg: {
    unit: "kg",
    shortLabel: "kg",
    labelEn: "Kilograms (kg)",
    labelVi: "Kilôgam (kg)",
    toKgFactor: 1,
    maxDecimals: 3,
    placeholder: "0.5",
    presets: [0.25, 0.5, 1, 2],
  },
  ml: {
    unit: "ml",
    shortLabel: "ml",
    labelEn: "Milliliters (ml)",
    labelVi: "Mililít (ml)",
    toKgFactor: 0.001,
    maxDecimals: 1,
    placeholder: "150",
    presets: [100, 150, 250, 500],
  },
  oz: {
    unit: "oz",
    shortLabel: "oz",
    labelEn: "Ounces (oz)",
    labelVi: "Ounce (oz)",
    toKgFactor: 0.028349523125,
    maxDecimals: 2,
    placeholder: "8",
    presets: [4, 8, 12, 16],
  },
  lb: {
    unit: "lb",
    shortLabel: "lb",
    labelEn: "Pounds (lb)",
    labelVi: "Pound (lb)",
    toKgFactor: 0.45359237,
    maxDecimals: 2,
    placeholder: "1",
    presets: [0.5, 1, 2, 5],
  },
};

export const WEIGHT_UNIT_ORDER: WeightUnit[] = ["g", "kg", "ml", "oz", "lb"];

export function toKilograms(value: number, unit: WeightUnit): number {
  const kg = value * WEIGHT_UNITS[unit].toKgFactor;
  return Math.round(kg * 10000) / 10000;
}

export function fromKilograms(kg: number, unit: WeightUnit): number {
  const cfg = WEIGHT_UNITS[unit];
  const converted = kg / cfg.toKgFactor;
  return Number(converted.toFixed(cfg.maxDecimals));
}

export function formatKg(kg: number): string {
  return String(Number(kg.toFixed(3)));
}
