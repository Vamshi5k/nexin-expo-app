import type { BatteryRange, ChargeMode, Estimate } from '../types/charging.types';

export type StartBody = {
  connectorId: number | string;
  amount: number;
  energy: number;
  percentage?: number;
};

type StartInput = {
  connectorId: string;
  mode: ChargeMode;
  estimate: Estimate;
  battery: BatteryRange;
};

// The old app's body: amount in rupees and energy in kWh (2 decimals) on every tab, plus the
// target battery % on the Battery tab. Connector ids go as numbers, as the API sends them.
export function startBody({ connectorId, mode, estimate, battery }: StartInput): StartBody {
  return {
    connectorId: /^\d+$/.test(connectorId) ? Number(connectorId) : connectorId,
    amount: estimate.totalPaise / 100,
    energy: Math.round(estimate.kwh * 100) / 100,
    ...(mode === 'battery' ? { percentage: battery.end } : {}),
  };
}

// "1:05" for the Preparing countdown.
export function clock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
