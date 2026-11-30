import type { ConnectorState } from '@brand/schema';

type NumberLike = number | string | null | undefined;

export type ChargerSummaryDto = {
  chargerId?: string | null;
  powerType?: string | null;
  capacity?: NumberLike;
  station?: { id?: number | string | null; name?: string | null } | null;
  tariff?: { price?: NumberLike; gst?: NumberLike }[] | null;
  connectors?:
    | {
        connectorId?: number | string | null;
        portType?: string | null;
        status?: string | null;
      }[]
    | null;
};

export type ChargerSummary = {
  chargerId: string;
  connectorId: string;
  stationName: string;
  powerType: string | null;
  isDc: boolean;
  capacityKw: number | null;
  portType: string | null;
  connectorState: ConnectorState;
  connectorLabel: string;
  ratePaise: number;
  gstPercent: number;
};

export type ChargeMode = 'amount' | 'energy' | 'battery';

export type BatteryRange = { start: number; end: number };

export type ChargeInputs = {
  amount: string;
  energy: string;
  battery: BatteryRange;
};

export type Estimate = {
  basePaise: number;
  taxPaise: number;
  totalPaise: number;
  kwh: number;
  // Null without the vehicle's battery size.
  batteryGain: number | null;
  targetPercent: number | null;
};
