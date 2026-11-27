import { toConnectorStatus } from '@/features/stations';

import { api, unwrap, type Envelope } from '@/core/api';
import { ENDPOINTS } from '@/core/endpoints';
import { rupeesToPaise } from '@/shared/utils/money';

import type { ChargerSummary, ChargerSummaryDto } from '../types/charging.types';

const text = (v: string | number | null | undefined) => {
  const s = v === null || v === undefined ? '' : String(v).trim();
  return s || null;
};

const num = (v: number | string | null | undefined) => {
  const n = typeof v === 'string' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
};

// The API answers with the asked connector first; fall back to the requested ids so a charger
// that leaves one out still renders.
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

export const chargingApi = {
  getCharger: async (chargerId: string, connectorId: string): Promise<ChargerSummary> => {
    const res = await api.get<Envelope<ChargerSummaryDto>>(ENDPOINTS.STATIONS.CHARGER(chargerId), {
      params: { connectorId },
    });
    return toChargerSummary(unwrap(res), { chargerId, connectorId });
  },
};
