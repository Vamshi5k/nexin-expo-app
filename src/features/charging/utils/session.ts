import { formatPaise } from '@/shared/utils/money';

import type { SessionLimit } from './sessionLimit';
import { SESSION_COPY } from '../constants/charging.constants';
import { SESSION_STATUS } from '../constants/protocol.constants';
import type { ActiveSession, SessionState } from '../types/charging.types';

export function toSessionState(code: number | null): SessionState {
  if (code === null) return 'unknown';
  if ((SESSION_STATUS.completed as readonly number[]).includes(code)) return 'completed';
  if ((SESSION_STATUS.active as readonly number[]).includes(code)) return 'active';
  return 'failed';
}

// kWh x rate, plus GST, in paise (the old app's sum, without its float drift).
export function spentPaise(kwh: number, ratePaise: number, taxPercent: number): number {
  return Math.round(kwh * ratePaise * (1 + taxPercent / 100));
}

// "01:02:03" since the session started.
export function elapsed(startedAt: number | null, now: number): string {
  const total = startedAt ? Math.max(0, Math.floor((now - startedAt) / 1000)) : 0;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(Math.floor(total / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
}

// 3 decimals under 10 kWh so a slow AC session visibly moves, 2 above.
export function formatKwh(kwh: number): string {
  return kwh.toFixed(kwh < 10 ? 3 : 2);
}

// "2:45 pm" in the brand's locale.
export function clockTime(ms: number | null, locale: string): string | null {
  if (ms === null) return null;
  return new Date(ms).toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });
}

// A battery reading of 0 can't be told apart from "not sent" (#39), so it is hidden. Energy, cost
// and power show 0 as a real value.
export function shownBattery(percent: number | null): number | null {
  return percent && percent > 0 ? percent : null;
}

export type LimitView = {
  metric: 'amount' | 'energy' | 'battery' | 'none';
  value: string;
  // "of ₹200.00", or the plain label when there is no limit.
  caption: string;
  // 0..1 toward the limit; 0 when there is nothing to measure against.
  progress: number;
};

const clamp = (n: number) => Math.min(1, Math.max(0, n));

// The ring's centre and fill: progress toward the limit chosen on Charging Summary, falling back
// to the session's own targetKwh, else the amount so far with an empty ring.
export function limitView(
  session: Pick<ActiveSession, 'spentPaise' | 'kwh' | 'batteryPercent' | 'targetKwh'>,
  saved: SessionLimit | null,
): LimitView {
  const limit: Pick<SessionLimit, 'mode' | 'limit'> | null =
    saved ?? (session.targetKwh ? { mode: 'energy', limit: session.targetKwh } : null);
  const battery = shownBattery(session.batteryPercent);

  if (limit && limit.limit > 0) {
    if (limit.mode === 'amount') {
      return {
        metric: 'amount',
        value: formatPaise(session.spentPaise),
        caption: SESSION_COPY.of(formatPaise(limit.limit)),
        progress: clamp(session.spentPaise / limit.limit),
      };
    }
    if (limit.mode === 'energy') {
      return {
        metric: 'energy',
        value: formatKwh(session.kwh),
        caption: SESSION_COPY.of(`${formatKwh(limit.limit)} kWh`),
        progress: clamp(session.kwh / limit.limit),
      };
    }
    if (battery !== null) {
      return {
        metric: 'battery',
        value: `${battery}%`,
        caption: SESSION_COPY.of(`${limit.limit}%`),
        progress: clamp(battery / limit.limit),
      };
    }
  }

  return {
    metric: 'none',
    value: formatPaise(session.spentPaise),
    caption: SESSION_COPY.amountSoFar,
    progress: 0,
  };
}

export type RingCenter = { value: string; caption: string; progress: number };

// The ring's middle: the charging percentage. Battery % when the charger sends it (against the
// target on a battery limit), else progress toward an amount or kWh limit, else the kWh so far.
export function ringCenter(
  session: Pick<ActiveSession, 'spentPaise' | 'kwh' | 'batteryPercent' | 'targetKwh'>,
  saved: SessionLimit | null,
): RingCenter {
  const battery = shownBattery(session.batteryPercent);
  if (battery !== null) {
    const target = saved?.mode === 'battery' && saved.limit > 0 ? saved.limit : null;
    return {
      value: `${battery}%`,
      caption: target ? SESSION_COPY.of(`${target}%`) : SESSION_COPY.batteryLevel,
      progress: clamp(battery / (target ?? 100)),
    };
  }

  const view = limitView(session, saved);
  if (view.metric === 'amount' || view.metric === 'energy') {
    return {
      value: `${Math.round(view.progress * 100)}%`,
      caption: view.caption,
      progress: view.progress,
    };
  }
  return { value: formatKwh(session.kwh), caption: SESSION_COPY.energyDelivered, progress: 0 };
}

// A finished session's length: "1h 5m", "4m 20s" or "45s" (the old summary's format).
export function sessionDuration(startedAt: number | null, endedAt: number | null): string | null {
  if (startedAt === null || endedAt === null || endedAt < startedAt) return null;

  const total = Math.floor((endedAt - startedAt) / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h) return `${h}h ${m}m`;
  if (m) return `${m}m ${s}s`;
  return `${s}s`;
}

// Start → end battery, only when both readings are real (#39).
export function batteryRange(
  session: Pick<ActiveSession, 'startSoc' | 'stopSoc' | 'batteryPercent'>,
): { start: number; end: number } | null {
  const start = shownBattery(session.startSoc);
  const end = shownBattery(session.stopSoc) ?? shownBattery(session.batteryPercent);
  return start !== null && end !== null ? { start, end } : null;
}
