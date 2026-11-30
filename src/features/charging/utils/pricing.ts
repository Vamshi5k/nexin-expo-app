import type { BatteryRange, ChargeInputs, ChargeMode, Estimate } from '../types/charging.types';

const toNumber = (text: string) => {
  const n = Number(text);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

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
  capacityKwh: number | null;
};

const withTax = (basePaise: number, gstPercent: number) =>
  Math.round((basePaise * (100 + gstPercent)) / 100);

// The old app's maths in paise. Amount includes GST, so the cost is worked back from it.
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

  // The old app showed a made-up gain without a vehicle.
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

// `rate` is null when the server sent no tax %; the line is then just "Tax".
export type TaxLine = { kind: 'cgst' | 'sgst' | 'gst'; rate: string | null; paise: number };

const rateText = (n: number) => String(Math.round(n * 100) / 100);

// The brand's tax model (GST_SPLIT: CGST + SGST, each half; SINGLE: one GST line). The halves
// always add up to the total: the odd paisa goes to SGST. No rate known: one "Tax" line with the
// whole amount. 0%: one "GST (0%)" line, never two empty halves.
export function taxLines(
  taxPaise: number,
  gstPercent: number | null,
  model: 'GST_SPLIT' | 'SINGLE',
): TaxLine[] {
  if (gstPercent === null) return [{ kind: 'gst', rate: null, paise: taxPaise }];
  if (model === 'SINGLE' || gstPercent <= 0) {
    return [{ kind: 'gst', rate: rateText(Math.max(0, gstPercent)), paise: taxPaise }];
  }

  const half = Math.floor(taxPaise / 2);
  return [
    { kind: 'cgst', rate: rateText(gstPercent / 2), paise: half },
    { kind: 'sgst', rate: rateText(gstPercent / 2), paise: taxPaise - half },
  ];
}

// Never under the brand's minimum top-up, or Add Money would reject it.
export function topUpFor(shortfallPaise: number, minTopUpPaise: number): number {
  return Math.max(Math.ceil(Math.max(0, shortfallPaise) / 100) * 100, minTopUpPaise);
}

export function snapRange(range: BatteryRange, step: number, max: number): BatteryRange {
  const snap = (n: number) => Math.min(max, Math.max(0, Math.round(n / step) * step));
  const start = Math.min(snap(range.start), max - step);
  return { start, end: Math.max(snap(range.end), start + step) };
}

export const formatKwh = (kwh: number) => `${kwh.toFixed(kwh >= 100 ? 1 : 2)}`;

export const formatGain = (gain: number) => `+${gain.toFixed(gain >= 10 ? 0 : 1)}%`;

export function batteryAfter(start: number, gain: number | null): number | null {
  if (gain === null) return null;
  return Math.min(100, Math.round(start + gain));
}

// At the charger's rated power; the vehicle may draw less.
export function minutesFor(kwh: number, powerKw: number | null): number | null {
  if (!powerKw || powerKw <= 0 || kwh <= 0) return null;
  return Math.max(1, Math.round((kwh / powerKw) * 60));
}

// Rounded so 2.5 + 1 stays 3.5, not 3.5000000001.
export function stepValue(text: string, step: number, direction: 1 | -1): string {
  const current = Number(text);
  const base = Number.isFinite(current) ? current : 0;
  const next = Math.max(0, Math.round((base + step * direction) * 100) / 100);
  return next ? String(next) : '';
}

// + from below the minimum jumps to it; − stops at it.
export function stepAmount(text: string, step: number, min: number, direction: 1 | -1): string {
  const current = Number(text);
  const base = Number.isFinite(current) && current > 0 ? current : 0;
  if (direction > 0) return String(base < min ? min : Math.round((base + step) * 100) / 100);
  if (!base) return '';
  return String(Math.max(min, Math.round((base - step) * 100) / 100));
}

export const belowMinimum = (totalPaise: number, minPaise: number) =>
  totalPaise > 0 && totalPaise < minPaise;
