// Not pure: keeps stations in memory for this app run and calls the API to fill them.
// Station Details opens with what the tapped card knew, and a station seen before reopens at
// once; both refresh in the background. GET /station/:id takes 1.3-1.6 s (OPEN_QUESTIONS #41).
import { sessionStore } from '@/core/session';

import { stationsApi } from '../api/stations.api';
import type { FavouriteStation, NearbyStation, StationDetails } from '../types/stations.types';

type Entry = { station: StationDetails; full: boolean };

const MAX_ENTRIES = 40;
const entries = new Map<string, Entry>();
const inflight = new Map<string, Promise<StationDetails>>();

const remember = (id: string, entry: Entry) => {
  entries.delete(id);
  entries.set(id, entry);
  if (entries.size > MAX_ENTRIES) entries.delete(entries.keys().next().value as string);
};

// What a list or map card knows: enough for the hero, name and address; chargers come later.
export const toStationSeed = (station: NearbyStation | FavouriteStation): StationDetails | null => {
  const coords = 'coordinates' in station ? station.coordinates : station;
  if (!coords) return null;

  return {
    id: station.id,
    name: station.name,
    address: station.address,
    status: station.status,
    rawStatus: 'rawStatus' in station ? station.rawStatus : '',
    latitude: coords.latitude,
    longitude: coords.longitude,
    phone: null,
    accessType: null,
    amenities: [],
    imageUrls: [],
    chargers: [],
  };
};

export const peekStation = (id: string): Entry | null => entries.get(id) ?? null;

// One request per station at a time: the card press starts it and the screen joins it.
export const fetchStation = (id: string): Promise<StationDetails> => {
  const running = inflight.get(id);
  if (running) return running;

  const request = stationsApi
    .getDetails(id)
    .then(station => {
      remember(id, { station, full: true });
      return station;
    })
    .finally(() => inflight.delete(id));
  inflight.set(id, request);
  return request;
};

export const prefetchStation = (id: string, seed: StationDetails | null) => {
  if (seed && !entries.get(id)?.full) remember(id, { station: seed, full: false });
  fetchStation(id).catch(() => undefined);
};

export const clearStationCache = () => {
  entries.clear();
  inflight.clear();
};

sessionStore.subscribe((next, prev) => {
  if (next.mode !== prev.mode) clearStationCache();
});
