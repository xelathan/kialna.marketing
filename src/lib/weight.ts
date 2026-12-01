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
  aliases: string[];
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
    aliases: ["g", "gm", "gms", "gram", "grams"],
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
    aliases: ["kg", "kgs", "kilo", "kilos", "kilogram", "kilograms"],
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
    aliases: ["ml", "mls", "milliliter", "milliliters", "millilitre", "millilitres"],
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
    aliases: ["oz", "ozs", "ounce", "ounces"],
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
    aliases: ["lb", "lbs", "pound", "pounds"],
  },
};

export const WEIGHT_UNIT_ORDER: WeightUnit[] = ["g", "kg", "ml", "oz", "lb"];

export const WEIGHT_QUICK_PRESETS: Array<{ value: number; unit: WeightUnit; label: string }> = [
  { value: 150, unit: "ml", label: "150 ml" },
  { value: 250, unit: "g", label: "250 g" },
  { value: 500, unit: "g", label: "500 g" },
  { value: 1, unit: "kg", label: "1 kg" },
  { value: 8, unit: "oz", label: "8 oz" },
  { value: 1, unit: "lb", label: "1 lb" },
];

const UNIT_ALIAS_MAP: Record<string, WeightUnit> = Object.values(WEIGHT_UNITS).reduce(
  (acc, cfg) => {
    for (const alias of cfg.aliases) {
      acc[alias] = cfg.unit;
    }
    return acc;
  },
  {} as Record<string, WeightUnit>
);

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

export function normalizeWeightUnit(unit?: string | null): WeightUnit {
  if (unit && unit in WEIGHT_UNITS) {
    return unit as WeightUnit;
  }
  return "kg";
}

export function formatProductWeight(weightKg: number, weightUnit?: string | null): string {
  const unit = normalizeWeightUnit(weightUnit);
  const value = fromKilograms(weightKg > 0 ? weightKg : 0.5, unit);
  return `${value} ${WEIGHT_UNITS[unit].shortLabel}`;
}

export const VND_TO_USD_RATE = 25000;

export function formatProductBasePrice(
  basePriceVND: number,
  priceCurrency?: string | null
): string {
  if (priceCurrency === "VND") {
    return `${Math.round(basePriceVND).toLocaleString()} VND`;
  }
  return `$${(basePriceVND / VND_TO_USD_RATE).toFixed(2)} USD`;
}

export type WeightParseResult =
  | {
      valid: true;
      value: number;
      unit: WeightUnit;
      kg: number;
      normalized: string;
    }
  | {
      valid: false;
      reason: "empty" | "invalid_format" | "missing_unit" | "invalid_unit" | "non_positive" | "too_heavy";
      rawUnit?: string;
    };

export function parseWeightInput(raw: string): WeightParseResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, reason: "empty" };
  }

  const match = trimmed.match(/^([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*([a-zA-Z]+)?$/);
  if (!match) {
    return { valid: false, reason: "invalid_format" };
  }

  const value = parseFloat(match[1]);
  if (isNaN(value) || value <= 0) {
    return { valid: false, reason: "non_positive" };
  }

  const rawUnit = match[2];
  if (!rawUnit) {
    return { valid: false, reason: "missing_unit" };
  }

  const unit = UNIT_ALIAS_MAP[rawUnit.toLowerCase()];
  if (!unit) {
    return { valid: false, reason: "invalid_unit", rawUnit };
  }

  const kg = toKilograms(value, unit);
  if (kg <= 0) {
    return { valid: false, reason: "non_positive" };
  }
  if (kg > MAX_PARCEL_WEIGHT_KG) {
    return { valid: false, reason: "too_heavy" };
  }

  const cleanValue = String(Number(value.toFixed(WEIGHT_UNITS[unit].maxDecimals)));
  return {
    valid: true,
    value,
    unit,
    kg,
    normalized: `${cleanValue} ${WEIGHT_UNITS[unit].shortLabel}`,
  };
}

export function getWeightValidationMessage(
  result: Extract<WeightParseResult, { valid: false }>,
  isVi: boolean
): string {
  switch (result.reason) {
    case "empty":
      return isVi
        ? "Vui lòng nhập khối lượng kèm đơn vị (VD: 150 ml, 250 g, 0.5 kg, 8 oz, 1 lb)."
        : "Please enter a weight with a unit (e.g. 150 ml, 250 g, 0.5 kg, 8 oz, 1 lb).";
    case "missing_unit":
      return isVi
        ? "Vui lòng chọn đúng đơn vị: g, kg, ml, oz hoặc lb (VD: 150 ml, 250 g)."
        : "Please include a valid unit: g, kg, ml, oz, or lb (e.g. 150 ml, 250 g).";
    case "invalid_unit":
      return isVi
        ? `Đơn vị "${result.rawUnit}" không hợp lệ. Chỉ hỗ trợ: g, kg, ml, oz, lb.`
        : `Invalid unit "${result.rawUnit}". Supported units: g, kg, ml, oz, lb.`;
    case "non_positive":
      return isVi ? "Khối lượng phải lớn hơn 0." : "Weight must be greater than 0.";
    case "too_heavy":
      return isVi
        ? `Khối lượng tối đa mỗi kiện là ${MAX_PARCEL_WEIGHT_KG} kg.`
        : `Max single parcel weight is ${MAX_PARCEL_WEIGHT_KG} kg.`;
    case "invalid_format":
    default:
      return isVi
        ? "Định dạng không hợp lệ. Nhập số kèm đơn vị: g, kg, ml, oz hoặc lb (VD: 150 ml)."
        : "Invalid format. Enter a number and unit: g, kg, ml, oz, or lb (e.g. 150 ml).";
  }
}
