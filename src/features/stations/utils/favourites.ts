import { canStartCharging } from './connector';
import type { FavouriteStation, NearbyStation, StationDetails } from '../types/stations.types';

// A favourite as the Stations card shows it. GET /station/favourites/all sends only the name,
// place and status (#43), so power, price and connectors come from the station's details
// once they load; until then the card shows what the favourite has.
export function toFavouriteCard(
  favourite: FavouriteStation,
  details: StationDetails | null,
): NearbyStation {
  const chargers = details?.chargers ?? [];
  const connectors = chargers.flatMap(charger => charger.connectors);
  const powers = chargers.flatMap(c => (c.capacityKw !== null ? [c.capacityKw] : []));
  const prices = chargers.flatMap(c => (c.pricePerKwhPaise !== null ? [c.pricePerKwhPaise] : []));
  const types = connectors.flatMap(c => (c.portType ? [c.portType] : []));

  return {
    id: favourite.id,
    name: favourite.name,
    address: favourite.address,
    latitude: favourite.coordinates?.latitude ?? 0,
    longitude: favourite.coordinates?.longitude ?? 0,
    distanceKm: favourite.distanceKm,
    status: details?.status ?? favourite.status,
    availableConnectors: details ? connectors.filter(c => canStartCharging(c.state)).length : null,
    totalConnectors: details ? connectors.length : null,
    connectorTypes: [...new Set(types)],
    maxPowerKw: powers.length ? Math.max(...powers) : null,
    pricePerKwhPaise: prices.length ? Math.min(...prices) : null,
  };
}
