// Reads and writes device storage (kv): the limit a driver chose on Charging Summary, kept per
// session id, because the live session from the server carries only `targetKwh` (#36).
import { kv, KV_KEYS } from '@/core/storage';

import type { ChargeMode } from '../types/charging.types';

// `limit` is paise for 'amount', kWh for 'energy' and the target % for 'battery'.
export type SessionLimit = { mode: ChargeMode; limit: number; connectorId: string };

type Stored = SessionLimit & { savedAt: number };
type StoredMap = Record<string, Stored>;

export const SESSION_LIMIT_TTL_MS = 24 * 60 * 60 * 1000;

export function pruneLimits(map: StoredMap, now: number): StoredMap {
  return Object.fromEntries(
    Object.entries(map).filter(([, entry]) => now - entry.savedAt < SESSION_LIMIT_TTL_MS),
  );
}

const read = (): StoredMap => kv.getJSON<StoredMap>(KV_KEYS.sessionLimits) ?? {};
const write = (map: StoredMap) => kv.setJSON(KV_KEYS.sessionLimits, map);

export function saveSessionLimit(sessionId: string, limit: SessionLimit, now = Date.now()): void {
  write({ ...read(), [sessionId]: { ...limit, savedAt: now } });
}

export function readSessionLimit(sessionId: string): SessionLimit | null {
  const entry = read()[sessionId];
  if (!entry) return null;
  return { mode: entry.mode, limit: entry.limit, connectorId: entry.connectorId };
}

export function removeSessionLimit(sessionId: string): void {
  const map = read();
  if (!(sessionId in map)) return;
  delete map[sessionId];
  write(map);
}

export function pruneSessionLimits(now = Date.now()): void {
  const map = read();
  const kept = pruneLimits(map, now);
  if (Object.keys(kept).length !== Object.keys(map).length) write(kept);
}
