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

// GET /device-transactions/running/:sessionId, fields as BLUEPRINT C3 lists them.
export type ActiveSessionDto = {
  transaction?: {
    id?: number | string | null;
    transactionId?: number | string | null;
    chargerId?: number | string | null;
    status?: NumberLike;
    startDate?: string | null;
    updatedAt?: string | null;
    totalWh?: NumberLike;
    calcPrice?: NumberLike;
    calcTaxPercent?: NumberLike;
    price?: NumberLike;
    startSoc?: NumberLike;
    stopSoc?: NumberLike;
    targetKwh?: NumberLike;
    vehicleId?: number | string | null;
    macId?: string | null;
    charger?: {
      powerType?: string | null;
      chargerId?: string | null;
      station?: { name?: string | null; helpNumber?: string | null } | null;
    } | null;
  } | null;
  connectorDetails?: { portType?: string | null }[] | null;
  latestTransactionDetail?: {
    batteryPercentage?: NumberLike;
    powerOffered?: NumberLike;
    currentImportEv?: NumberLike;
  } | null;
};

export type SessionState = 'active' | 'completed' | 'failed' | 'unknown';

export type ActiveSession = {
  sessionId: string;
  // The transaction's database id (invoice) and OCPP id (stop).
  id: string | null;
  transactionId: string | null;
  // As the transaction names it; the stop endpoint takes this (#35).
  chargerId: string;
  chargerName: string;
  stationName: string;
  powerType: string | null;
  isDc: boolean;
  portType: string | null;
  state: SessionState;
  startedAt: number | null;
  // When the server last touched the session; on a finished one, when it ended.
  endedAt: number | null;
  kwh: number;
  ratePaise: number;
  taxPercent: number;
  spentPaise: number;
  // What the server charged (`price`); null while it hasn't settled one.
  paidPaise: number | null;
  batteryPercent: number | null;
  startSoc: number | null;
  stopSoc: number | null;
  powerKw: number | null;
  // `currentImportEv`, shown as kW like the old app (#36).
  evDemandKw: number | null;
  targetKwh: number | null;
  helpNumber: string | null;
  // The vehicle MAC the charger read, and the vehicle it matched; a MAC with no vehicle can be
  // linked for auto charge.
  macId: string | null;
  vehicleId: string | null;
};

// GET /device-transactions/running-transaction. BLUEPRINT says an array of sessions with
// `sessionId`; the old app read `data.sessionId` as one object. Both are accepted (#37).
export type RunningSessionDto = { sessionId?: number | string | null };

// `session` is filled in when the live check loaded it (the bar shows its details).
export type RunningSession = { sessionId: string; session?: ActiveSession };

// What linking a MAC to one of the driver's vehicles sends.
export type AutoChargeLink = {
  modelId: string;
  regNo: string;
  macId: string;
  maxAmountRupees: number | null;
};

export type AutoChargeBody = {
  modelId: number | string;
  regNo: string;
  vinNumber: string;
  maxAmount?: number;
};
