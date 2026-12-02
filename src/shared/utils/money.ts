import { brand } from '@/core/config';

export const rupeesToPaise = (value: number | string | null | undefined): number => {
  const n = typeof value === 'string' ? Number(value) : (value ?? 0);
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
};

export const formatPaise = (paise: number): string => {
  const rupees = paise / 100;
  const decimals = Number.isInteger(rupees) ? 0 : 2;
  return `${brand.currency.symbol}${rupees.toLocaleString(brand.locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: 2,
  })}`;
};

// Rates always show paise, so cards side by side read in one format.
export const formatRate = (paise: number): string =>
  `${brand.currency.symbol}${(paise / 100).toLocaleString(brand.locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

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
