import { toConnectorType, type ConnectorType } from '@/shared/components/connectors/types';

import type { NearbyStation } from '../types/stations.types';

export type NearbyFilter = { available: boolean; ac: boolean; dc: boolean };

export const NO_NEARBY_FILTER: NearbyFilter = { available: false, ac: false, dc: false };

const DC: ConnectorType[] = ['CCS1', 'CCS2', 'CHAdeMO', 'Bharat DC-01', 'GBT'];

export const isDc = (type: string) => {
  const known = toConnectorType(type);
  return known ? DC.includes(known) : false;
};

// AC and DC together mean either; Available narrows whatever else is picked.
export function matchesNearby(station: NearbyStation, filter: NearbyFilter): boolean {
  if (filter.available && (station.availableConnectors ?? 0) <= 0) return false;
  if (!filter.ac && !filter.dc) return true;

  return station.connectorTypes.some(type => (isDc(type) ? filter.dc : filter.ac));
}

// One letter: two could read as a plug type ("Demo Charging" -> "DC").
export const initial = (name: string) => (name.trim().match(/[a-z0-9]/i)?.[0] ?? '').toUpperCase();
