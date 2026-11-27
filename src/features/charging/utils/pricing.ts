import type { BatteryRange, ChargeInputs, ChargeMode, Estimate } from '../types/charging.types';

const toNumber = (text: string) => {
  const n = Number(text);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

// Digits and one decimal point, at most two decimals: "1,2a0.555" -> "120.55".
export function cleanDecimal(text: string, maxLength: number): string {
  const digits = text.replace(/[^\d.]/g, '');
  const [whole = '', ...rest] = digits.split('.');
  const value = rest.length ? `${whole}.${rest.join('').slice(0, 2)}` : whole;
  return value.slice(0, maxLength);
}

type EstimateInput = {
  mode: ChargeMode;
  inputs: ChargeInputs;
  ratePaise: number;
  gstPercent: number;
  // The selected vehicle's battery, for battery % estimates.
  capacityKwh: number | null;
};

const withTax = (basePaise: number, gstPercent: number) =>
  Math.round((basePaise * (100 + gstPercent)) / 100);

// The old app's maths, kept exactly, in paise. Amount is what the driver pays including GST, so
// the charging cost is worked back from it; kWh and Battery work forward from the units.
export function estimate({
  mode,
  inputs,
  ratePaise,
  gstPercent,
  capacityKwh,
}: EstimateInput): Estimate {
  const capacity = capacityKwh && capacityKwh > 0 ? capacityKwh : null;
  let basePaise = 0;
  let totalPaise = 0;
  let kwh = 0;

  if (mode === 'amount') {
    totalPaise = Math.round(toNumber(inputs.amount) * 100);
    basePaise = Math.round((totalPaise * 100) / (100 + gstPercent));
    kwh = ratePaise ? basePaise / ratePaise : 0;
  }

  if (mode === 'energy') {
    kwh = toNumber(inputs.energy);
    basePaise = Math.round(kwh * ratePaise);
    totalPaise = withTax(basePaise, gstPercent);
  }

  const gain = Math.max(0, inputs.battery.end - inputs.battery.start);
  if (mode === 'battery') {
    kwh = capacity ? (gain * capacity) / 100 : 0;
    basePaise = Math.round(kwh * ratePaise);
    totalPaise = withTax(basePaise, gstPercent);
  }

  // The old app divided by 1 without a vehicle, which showed a made-up gain; leave it out.
  let batteryGain: number | null = null;
  if (mode === 'battery') batteryGain = capacity ? gain : null;
  else if (capacity) batteryGain = kwh / (capacity / 100);

  return {
    basePaise,
    taxPaise: totalPaise - basePaise,
    totalPaise,
    kwh,
    batteryGain,
    targetPercent: mode === 'battery' && capacity ? inputs.battery.end : null,
  };
}

export type TaxLine = { kind: 'cgst' | 'sgst' | 'gst'; rate: string; paise: number };

const rateText = (n: number) => String(Math.round(n * 100) / 100);

// GST split in half as CGST and SGST (paise rounding goes to SGST), or one GST line.
export function taxLines(
  taxPaise: number,
  gstPercent: number,
  model: 'GST_SPLIT' | 'SINGLE',
): TaxLine[] {
  if (model === 'SINGLE') return [{ kind: 'gst', rate: rateText(gstPercent), paise: taxPaise }];

  const half = Math.floor(taxPaise / 2);
  return [
    { kind: 'cgst', rate: rateText(gstPercent / 2), paise: half },
    { kind: 'sgst', rate: rateText(gstPercent / 2), paise: taxPaise - half },
  ];
}

// What to suggest topping up: the shortfall rounded up to whole rupees, never under the
// brand's minimum top-up, so the Add Money screen accepts it.
export function topUpFor(shortfallPaise: number, minTopUpPaise: number): number {
  return Math.max(Math.ceil(Math.max(0, shortfallPaise) / 100) * 100, minTopUpPaise);
}

// Keeps a dragged range on the step grid, inside 0..max and at least one step wide.
export function snapRange(range: BatteryRange, step: number, max: number): BatteryRange {
  const snap = (n: number) => Math.min(max, Math.max(0, Math.round(n / step) * step));
  const start = Math.min(snap(range.start), max - step);
  return { start, end: Math.max(snap(range.end), start + step) };
}

export const formatKwh = (kwh: number) => `${kwh.toFixed(kwh >= 100 ? 1 : 2)}`;

export const formatGain = (gain: number) => `+${gain.toFixed(gain >= 10 ? 0 : 1)}%`;

// Where the battery ends up: the start plus the gain, never past full.
export function batteryAfter(start: number, gain: number | null): number | null {
  if (gain === null) return null;
  return Math.min(100, Math.round(start + gain));
}

// A rough time at the charger's rated power; the vehicle may draw less.
export function minutesFor(kwh: number, powerKw: number | null): number | null {
  if (!powerKw || powerKw <= 0 || kwh <= 0) return null;
  return Math.max(1, Math.round((kwh / powerKw) * 60));
}

// One − or + on a typed value: never below zero, and no float noise ("2.5" + 1 -> "3.5").
export function stepValue(text: string, step: number, direction: 1 | -1): string {
  const current = Number(text);
  const base = Number.isFinite(current) ? current : 0;
  const next = Math.max(0, Math.round((base + step * direction) * 100) / 100);
  return next ? String(next) : '';
}

// − / + on the amount: + from below the minimum jumps to it, − never goes under it.
export function stepAmount(text: string, step: number, min: number, direction: 1 | -1): string {
  const current = Number(text);
  const base = Number.isFinite(current) && current > 0 ? current : 0;
  if (direction > 0) return String(base < min ? min : Math.round((base + step) * 100) / 100);
  if (!base) return '';
  return String(Math.max(min, Math.round((base - step) * 100) / 100));
}

// A total under the brand's minimum can't start; zero means nothing chosen yet.
export const belowMinimum = (totalPaise: number, minPaise: number) =>
  totalPaise > 0 && totalPaise < minPaise;
