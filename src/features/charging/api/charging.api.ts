import { Platform } from 'react-native';

import { isAxiosError } from 'axios';

import { toConnectorStatus } from '@/features/stations';

import { api, statusOf, unwrap, type Envelope } from '@/core/api';
import { ENDPOINTS } from '@/core/endpoints';
import { log } from '@/core/log';
import { rupeesToPaise } from '@/shared/utils/money';

import { CHARGING_LOG } from '../constants/protocol.constants';
import type { ChargerSummary, ChargerSummaryDto } from '../types/charging.types';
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
