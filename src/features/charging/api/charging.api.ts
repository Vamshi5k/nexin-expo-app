import { Platform } from 'react-native';

import { isAxiosError } from 'axios';

import { toConnectorStatus } from '@/features/stations';

import { api, statusOf, unwrap, type Envelope } from '@/core/api';
import { ENDPOINTS } from '@/core/endpoints';
import { log } from '@/core/log';
import { rupeesToPaise } from '@/shared/utils/money';

import { AUTO_CHARGE_METHOD, AUTO_CHARGE_TYPE } from '../constants/charging.constants';
import { CHARGING_LOG } from '../constants/protocol.constants';
import type {
  ActiveSession,
  ActiveSessionDto,
  AutoChargeBody,
  AutoChargeLink,
  ChargerSummary,
  ChargerSummaryDto,
  RunningSession,
  RunningSessionDto,
} from '../types/charging.types';
import { spentPaise, toSessionState } from '../utils/session';
import type { StartBody } from '../utils/start';

const text = (v: string | number | null | undefined) => {
  const s = v === null || v === undefined ? '' : String(v).trim();
  return s || null;
};

const num = (v: number | string | null | undefined) => {
  const n = typeof v === 'string' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
};

export const chargerNotFound = () =>
  Object.assign(new Error('Charger not found'), { name: 'ChargerNotFound' });

export const isChargerNotFound = (error: unknown): boolean =>
  (error instanceof Error && error.name === 'ChargerNotFound') || statusOf(error) === 404;

// No charger, or it lists its connectors and the asked one isn't among them (e.g. a QR code for
// a connector that was removed). Without this the summary would show the first connector.
export const isMissingConnector = (
  dto: ChargerSummaryDto | null | undefined,
  connectorId: string,
): boolean => {
  if (!dto) return true;

  const ids = (dto.connectors ?? []).map(c => text(c.connectorId)).filter(Boolean);
  return ids.length > 0 && !ids.includes(connectorId);
};

// Fall back to the requested ids when the charger leaves the connector out.
export const toChargerSummary = (
  dto: ChargerSummaryDto,
  requested: { chargerId: string; connectorId: string },
): ChargerSummary => {
  const connector =
    dto.connectors?.find(c => text(c.connectorId) === requested.connectorId) ?? dto.connectors?.[0];
  const tariff = dto.tariff?.[0];
  const powerType = text(dto.powerType)?.toUpperCase() ?? null;
  const status = toConnectorStatus(connector?.status);

  return {
    chargerId: text(dto.chargerId) ?? requested.chargerId,
    connectorId: text(connector?.connectorId) ?? requested.connectorId,
    stationName: text(dto.station?.name) ?? '',
    powerType,
    isDc: powerType === 'DC',
    capacityKw: num(dto.capacity),
    portType: text(connector?.portType),
    connectorState: status.state,
    connectorLabel: status.label,
    ratePaise: rupeesToPaise(num(tariff?.price)),
    gstPercent: Math.max(0, num(tariff?.gst) ?? 0),
  };
};

const time = (v: string | null | undefined) => {
  const ms = v ? Date.parse(v) : NaN;
  return Number.isFinite(ms) ? ms : null;
};

export const toActiveSession = (dto: ActiveSessionDto, sessionId: string): ActiveSession => {
  const tx = dto.transaction ?? {};
  const latest = dto.latestTransactionDetail ?? {};
  const powerType = text(tx.charger?.powerType)?.toUpperCase() ?? null;
  const kwh = Math.max(0, num(tx.totalWh) ?? 0) / 1000;
  const ratePaise = rupeesToPaise(num(tx.calcPrice));
  const taxPercent = Math.max(0, num(tx.calcTaxPercent) ?? 0);
  const stopSoc = num(tx.stopSoc);
  const target = num(tx.targetKwh);
  const price = num(tx.price);

  return {
    sessionId,
    id: text(tx.id),
    transactionId: text(tx.transactionId),
    chargerId: text(tx.chargerId) ?? text(tx.charger?.chargerId) ?? '',
    chargerName: text(tx.charger?.chargerId) ?? text(tx.chargerId) ?? '',
    stationName: text(tx.charger?.station?.name) ?? '',
    powerType,
    isDc: powerType === 'DC',
    portType: text(dto.connectorDetails?.[0]?.portType),
    state: toSessionState(num(tx.status)),
    startedAt: time(tx.startDate),
    endedAt: time(tx.updatedAt),
    kwh,
    ratePaise,
    taxPercent,
    spentPaise: spentPaise(kwh, ratePaise, taxPercent),
    paidPaise: price !== null ? rupeesToPaise(price) : null,
    batteryPercent: num(latest.batteryPercentage) ?? (stopSoc && stopSoc > 0 ? stopSoc : null),
    startSoc: num(tx.startSoc),
    stopSoc,
    powerKw: num(latest.powerOffered),
    evDemandKw: num(latest.currentImportEv),
    targetKwh: target && target > 0 ? target : null,
    helpNumber: text(tx.charger?.station?.helpNumber),
    macId: text(tx.macId),
    vehicleId: text(tx.vehicleId),
  };
};

export const toRunningSessions = (data: unknown): RunningSession[] => {
  const items: unknown[] = Array.isArray(data) ? data : data ? [data] : [];
  const ids = items
    .map(item => (item && typeof item === 'object' ? (item as RunningSessionDto).sessionId : null))
    .map(id => text(id ?? null))
    .filter((id): id is string => !!id);
  return [...new Set(ids)].map(sessionId => ({ sessionId }));
};

// The old app's body for linking a MAC: model, plate, the MAC as `vinNumber`, max amount.
export const toAutoChargeBody = (link: AutoChargeLink): AutoChargeBody => {
  const amount = link.maxAmountRupees;

  return {
    modelId: /^\d+$/.test(link.modelId) ? Number(link.modelId) : link.modelId,
    regNo: link.regNo.trim().toUpperCase(),
    vinNumber: link.macId.trim().toUpperCase(),
    ...(amount !== null ? { maxAmount: amount } : {}),
  };
};

export const unexpectedStartResponse = () =>
  Object.assign(new Error("The charger didn't return a session. Please try again."), {
    name: 'UnexpectedStartResponse',
  });

// BLUEPRINT and the old app: `data` is the session id. Anything else is reported, not guessed.
export const toStartedSessionId = (data: unknown): string | null =>
  typeof data === 'string' || typeof data === 'number' ? String(data).trim() || null : null;

// Dev builds log every start/stop response for OPEN_QUESTIONS (#34); log drops info in release.
const logResponse = (label: string, status: number | undefined, data: unknown) =>
  log.info(`${CHARGING_LOG} ${label} <- ${status ?? 'no response'}`, data);

export const chargingApi = {
  getCharger: async (chargerId: string, connectorId: string): Promise<ChargerSummary> => {
    const res = await api.get<Envelope<ChargerSummaryDto>>(ENDPOINTS.STATIONS.CHARGER(chargerId), {
      params: { connectorId },
    });
    const dto = unwrap(res);
    if (isMissingConnector(dto, connectorId)) throw chargerNotFound();
    return toChargerSummary(dto, { chargerId, connectorId });
  },

  getRunningSessions: async (): Promise<RunningSession[]> => {
    const res = await api.get<Envelope<unknown>>(ENDPOINTS.CHARGING.RUNNING);
    logResponse('running', res.status, res.data);
    return toRunningSessions(unwrap(res));
  },

  // The list can still name a session that has finished (#37), so each one is checked against
  // its own status; status 1 is "not running" in both the blueprint and the old app (#27). A
  // check that fails keeps the session: better a bar too many than a lost live session.
  getLiveSessions: async (): Promise<RunningSession[]> => {
    const listed = await chargingApi.getRunningSessions();
    const checked = await Promise.all(
      listed.map(item =>
        chargingApi
          .getSession(item.sessionId)
          .then(session => (session.state === 'completed' ? null : { ...item, session }))
          .catch(() => item),
      ),
    );
    return checked.filter((item): item is RunningSession => item !== null);
  },

  getSession: async (sessionId: string): Promise<ActiveSession> => {
    const res = await api.get<Envelope<ActiveSessionDto>>(ENDPOINTS.CHARGING.SESSION(sessionId));
    logResponse(`session ${sessionId}`, res.status, res.data);
    return toActiveSession(unwrap(res) ?? {}, sessionId);
  },

  // TODO(backend): #38. The response's data.sessionId is logged, not needed: the app already
  // knows the session.
  stopCharging: async (chargerId: string, transactionId: string): Promise<void> => {
    const body = {
      transactionId: /^\d+$/.test(transactionId) ? Number(transactionId) : transactionId,
    };
    log.info(`${CHARGING_LOG} stop -> ${chargerId}`, body);
    try {
      const res = await api.post<Envelope<unknown>>(ENDPOINTS.CHARGING.STOP(chargerId), body, {
        params: { platform: Platform.OS },
      });
      logResponse('stop', res.status, res.data);
    } catch (error) {
      if (isAxiosError(error)) logResponse('stop', error.response?.status, error.response?.data);
      throw error;
    }
  },

  linkAutoCharge: async (vehicleId: string, link: AutoChargeLink): Promise<void> => {
    await api.request({
      method: AUTO_CHARGE_METHOD,
      url: ENDPOINTS.VEHICLES.ITEM(vehicleId),
      params: { type: AUTO_CHARGE_TYPE },
      data: toAutoChargeBody(link),
    });
  },

  startCharging: async (chargerId: string, body: StartBody): Promise<string> => {
    log.info(`${CHARGING_LOG} start -> ${chargerId}`, body);
    try {
      const res = await api.post<Envelope<unknown>>(ENDPOINTS.CHARGING.START(chargerId), body, {
        params: { platform: Platform.OS },
      });
      logResponse('start', res.status, res.data);
      const sessionId = toStartedSessionId(unwrap(res));
      if (!sessionId) throw unexpectedStartResponse();
      return sessionId;
    } catch (error) {
      if (isAxiosError(error)) logResponse('start', error.response?.status, error.response?.data);
      throw error;
    }
  },
};
