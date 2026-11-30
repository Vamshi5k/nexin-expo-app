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

// 0..1 for the ring: battery % when the charger reports it (DC), else kWh against the session's
// target. Null when neither is known; the old app assumed 20 kWh, which made the ring lie.
export function ringProgress(
  session: Pick<ActiveSession, 'batteryPercent' | 'kwh' | 'targetKwh'>,
): number | null {
  if (session.batteryPercent !== null)
    return Math.min(1, Math.max(0, session.batteryPercent / 100));
  if (session.targetKwh) return Math.min(1, session.kwh / session.targetKwh);
  return null;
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
