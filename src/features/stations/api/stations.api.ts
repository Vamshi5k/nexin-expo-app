import { api, toPage, unwrap, type Envelope, type Page } from '@/core/api';
import { ENDPOINTS } from '@/core/endpoints';
import { log } from '@/core/log';
import { rupeesToPaise } from '@/shared/utils/money';

import type {
  Charger,
  Connector,
  Coordinates,
  FavouriteDto,
  FavouriteStation,
  NearbyStation,
  NearbyStationDto,
  StationDetails,
  StationDetailsDto,
  StationFilters,
  StationPin,
  StationPinDto,
  StationSearchQuery,
} from '../types/stations.types';
import { freeConnectors, toConnectorStatus } from '../utils/connector';
import { toFilterParams } from '../utils/filters';
import { liveStationStatus, toStationStatus } from '../utils/status';

type NumberLike = number | string | null | undefined;

const toNumber = (value: NumberLike): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

const joinAddress = (...parts: (string | null | undefined)[]) =>
  parts
    .map(part => part?.trim())
    .filter(Boolean)
    .join(', ');

const splitList = (value: string | null | undefined) =>
  (value ?? '')
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);

export const toStationPin = (dto: StationPinDto): StationPin | null => {
  const latitude = toNumber(dto.stationLocation?.latitude);
  const longitude = toNumber(dto.stationLocation?.longitude);
  if (latitude === null || longitude === null) return null;

  return {
    id: String(dto.id),
    name: dto.name?.trim() || '—',
    latitude,
    longitude,
    status: toStationStatus(dto.status ?? dto.stationStatus),
  };
};

export const toNearbyStation = (dto: NearbyStationDto): NearbyStation | null => {
  const location = dto.stationLocation;
  const latitude = toNumber(location?.latitude);
  const longitude = toNumber(location?.longitude);
  if (latitude === null || longitude === null) return null;

  const price = toNumber(dto.minStartingPrice);
  const availableConnectors = toNumber(dto.availableConnectors);

  return {
    id: String(dto.id),
    name: dto.name?.trim() || '—',
    address: joinAddress(location?.address, location?.city),
    latitude,
    longitude,
    distanceKm: toNumber(dto.distance),
    availableConnectors,
    totalConnectors: toNumber(dto.totalConnectors),
    connectorTypes: splitList(dto.connectorTypes),
    maxPowerKw: toNumber(dto.maxPowerOutput),
    pricePerKwhPaise: price === null ? null : rupeesToPaise(price),
    status: liveStationStatus(dto.status ?? dto.stationStatus, availableConnectors),
  };
};

type ChargerDto = NonNullable<StationDetailsDto['chargers']>[number];
type ConnectorDto = NonNullable<ChargerDto['connectors']>[number];

const text = (value: string | null | undefined) => value?.trim() || null;

// Only http(s) links can be images; anything else would render as an empty box.
const webUrl = (value: string | null | undefined) => {
  const url = text(value);
  return url && /^https?:\/\/\S+$/i.test(url) ? url : null;
};

const toConnector = (dto: ConnectorDto, index: number): Connector => ({
  id: String(dto.id ?? index),
  connectorId: String(dto.connectorId ?? index + 1),
  portType: text(dto.portType),
  ...toConnectorStatus(dto.status),
  socPercent: toNumber(dto.currentSoc),
  minutesToFull: toNumber(dto.estimatedFullChargeMinutes),
});

// A charger without a tariff used to crash the old mapper; it now just has no price.
const toCharger = (dto: ChargerDto, index: number): Charger => {
  const price = toNumber(dto.tariff?.[0]?.price);

  return {
    id: String(dto.id ?? index),
    chargerId: text(dto.chargerId) ?? String(dto.id ?? index + 1),
    capacityKw: toNumber(dto.capacity),
    powerType: text(dto.powerType)?.toUpperCase() ?? null,
    pricePerKwhPaise: price === null ? null : rupeesToPaise(price),
    connectors: (dto.connectors ?? []).map(toConnector),
  };
};

export const toStationDetails = (dto: StationDetailsDto): StationDetails => {
  const location = dto.stationLocation;
  const chargers = (dto.chargers ?? []).map(toCharger);
  const free = chargers.reduce((sum, charger) => sum + freeConnectors(charger), 0);
  const rawStatus = text(dto.status ?? dto.stationStatus) ?? '';
  const status = liveStationStatus(rawStatus, free);

  return {
    id: String(dto.id),
    name: dto.name?.trim() || '—',
    address: joinAddress(location?.address, location?.city),
    latitude: toNumber(location?.latitude) ?? 0,
    longitude: toNumber(location?.longitude) ?? 0,
    status,
    // Blank shows the status's own label instead of the server's outdated text.
    rawStatus: status === toStationStatus(rawStatus) ? rawStatus : '',
    phone: text(dto.helpNumber),
    accessType: text(dto.stationType),
    amenities: (dto.amenities ?? []).map(item => text(item.name)).filter(isPresent),
    imageUrls: (dto.stationMedia ?? []).map(media => webUrl(media.url)).filter(isPresent),
    chargers,
  };
};

export const toFavouriteIds = (dtos: FavouriteDto[]): string[] =>
  dtos.map(dto => (dto.stationId == null ? null : String(dto.stationId))).filter(isPresent);

function isPresent<T>(value: T | null): value is T {
  return value !== null;
}

// The old app loaded the first 100 favourites to mark hearts; keep the same window.
const FAVOURITES_WINDOW = 100;
export const FAVOURITES_PAGE_SIZE = 10;

const coord = (v: number | string | null | undefined): number | null => {
  const n = typeof v === 'string' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
};

// Address, city and state without repeats ("Kakinada, Kakinada" reads once).
const placeLine = (parts: (string | null | undefined)[]): string => {
  const seen = new Set<string>();
  return parts
    .map(part => part?.trim())
    .filter((part): part is string => {
      if (!part || seen.has(part.toLowerCase())) return false;
      seen.add(part.toLowerCase());
      return true;
    })
    .join(', ');
};

export const toFavouriteStation = (dto: FavouriteDto): FavouriteStation | null => {
  if (dto.stationId == null) return null;
  const place = dto.station?.stationLocation;
  const latitude = coord(place?.latitude);
  const longitude = coord(place?.longitude);
  const rawStatus = dto.station?.status?.trim() ?? '';
  return {
    id: String(dto.stationId),
    name: dto.station?.name?.trim() ?? '',
    address: placeLine([place?.address, place?.city, place?.state]),
    status: toStationStatus(rawStatus),
    rawStatus,
    stationType: dto.station?.stationType?.trim() || null,
    coordinates: latitude !== null && longitude !== null ? { latitude, longitude } : null,
    distanceKm: null,
  };
};

export const stationsApi = {
  // TODO(backend): accept map bounds so we stop loading every station at once.
  getLocations: async (filters: StationFilters): Promise<StationPin[]> => {
    const res = await api.get<Envelope<StationPinDto[] | null>>(ENDPOINTS.STATIONS.LOCATIONS, {
      params: toFilterParams(filters),
    });
    return (unwrap(res) ?? []).map(toStationPin).filter(isPresent);
  },

  getNearby: async (
    center: Coordinates,
    filters: StationFilters,
    limit: number,
  ): Promise<NearbyStation[]> => {
    const res = await api.get<Envelope<NearbyStationDto[] | null>>(ENDPOINTS.STATIONS.LIST, {
      params: {
        latitude: center.latitude,
        longitude: center.longitude,
        limit,
        page: 1,
        ...toFilterParams(filters),
      },
    });
    return (unwrap(res) ?? []).map(toNearbyStation).filter(isPresent);
  },

  // The Stations tab: nearest first, optionally filtered by name, one page at a time.
  searchStations: async ({
    center,
    search,
    page,
    limit,
    signal,
  }: StationSearchQuery): Promise<NearbyStation[]> => {
    const res = await api.get<Envelope<NearbyStationDto[] | null>>(ENDPOINTS.STATIONS.LIST, {
      params: {
        latitude: center.latitude,
        longitude: center.longitude,
        limit,
        page,
        ...(search ? { search } : {}),
      },
      signal,
    });
    log.info(`station search raw response\n${JSON.stringify(res.data, null, 2)}`);
    return (unwrap(res) ?? []).map(toNearbyStation).filter(isPresent);
  },

  getDetails: async (stationId: string): Promise<StationDetails> => {
    const res = await api.get<Envelope<StationDetailsDto>>(ENDPOINTS.STATIONS.DETAILS(stationId));
    return toStationDetails(unwrap(res));
  },

  getFavouriteIds: async (): Promise<string[]> => {
    const res = await api.get<Envelope<FavouriteDto[] | null>>(ENDPOINTS.STATIONS.FAVOURITES, {
      params: { page: 1, limit: FAVOURITES_WINDOW },
    });
    return toFavouriteIds(unwrap(res) ?? []);
  },

  getFavourites: async (page: number, search: string): Promise<Page<FavouriteStation>> => {
    const res = await api.get<Envelope<FavouriteDto[] | null>>(ENDPOINTS.STATIONS.FAVOURITES, {
      params: { page, limit: FAVOURITES_PAGE_SIZE, ...(search ? { search } : {}) },
    });
    const result = toPage(res);
    return {
      ...result,
      items: result.items.map(toFavouriteStation).filter((s): s is FavouriteStation => s !== null),
    };
  },

  // `isFavourite` is the new state, not a toggle (the old app always sent false).
  setFavourite: async (stationId: string, isFavourite: boolean): Promise<void> => {
    await api.post(ENDPOINTS.STATIONS.FAVOURITE(stationId), { isFavourite });
  },
};
