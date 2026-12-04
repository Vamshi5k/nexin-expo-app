import { useCallback, useEffect, useRef, useState } from 'react';
import type { ComponentRef, RefObject } from 'react';
import type { TextInput } from 'react-native';

import { router } from 'expo-router';

import { brand } from '@/core/config';
import { log } from '@/core/log';
import { useRequest } from '@/core/request';
import { useDebouncedValue } from '@/shared/utils/debounce';
import { toast } from '@/shared/utils/toast';

import { openStationDirections } from './useDirections';
import { useRefocus } from './useRefocus';
import { useUserLocation } from './useUserLocation';
import { stationsApi } from '../api/stations.api';
import { LIST_COPY, SEARCH_DEBOUNCE_MS, STATIONS_PAGE_SIZE } from '../constants/stations.constants';
import type { Coordinates, NearbyStation } from '../types/stations.types';
import { appendPage, hasMorePages } from '../utils/list';
import { prefetchStation, toStationSeed } from '../utils/stationCache';

// Pages after the first, kept per search so a new search starts clean.
type MorePages = {
  key: string;
  items: NearbyStation[];
  page: number;
  hasMore: boolean;
};

type StationListOptions = {
  focusSearch: boolean;
  inputRef: RefObject<ComponentRef<typeof TextInput> | null>;
};

export type StationListState = 'loading' | 'location-off' | 'error' | 'empty' | 'ready';

const BRAND_CENTER: Coordinates = {
  latitude: brand.defaultRegion.lat,
  longitude: brand.defaultRegion.lng,
};

// Rounded so GPS jitter doesn't reload the list; about 100 m.
const keyFor = (center: Coordinates, search: string) =>
  `${center.latitude.toFixed(3)},${center.longitude.toFixed(3)}|${search}`;

// The Stations tab: nearest stations a page at a time, a debounced search, and hearts that
// flip at once and roll back if the server refuses. Answers for an older search are dropped.
export const useStationList = ({ focusSearch, inputRef }: StationListOptions) => {
  const { location, permission, readFailed, locate } = useUserLocation();
  const [query, setQuery] = useState('');
  const search = useDebouncedValue(query.trim(), SEARCH_DEBOUNCE_MS);
  const center = location ?? (readFailed ? BRAND_CENTER : null);
  const key = center ? keyFor(center, search) : null;
  // Lets a slow "load more" notice that the search moved on while it was waiting.
  const latestKey = useRef(key);
  useEffect(() => {
    latestKey.current = key;
  }, [key]);

  // Page 1 reloads whenever the place or the search term changes.
  const loadFirst = useCallback(
    () =>
      center
        ? stationsApi.searchStations({ center, search, page: 1, limit: STATIONS_PAGE_SIZE })
        : Promise.resolve([]),
    // `center` is captured through `key`; a new object with the same place must not reload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );
  const first = useRequest(loadFirst, { enabled: key !== null });

  const [more, setMore] = useState<MorePages | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const extra = more && more.key === key ? more : null;
  const firstPage = first.data ?? [];
  const stations = extra ? appendPage(firstPage, extra.items) : firstPage;
  const hasMore = extra ? extra.hasMore : hasMorePages(firstPage.length, STATIONS_PAGE_SIZE);

  // Opened from the map's search pill: put the cursor in the field.
  useEffect(() => {
    if (!focusSearch) return;
    inputRef.current?.focus();
    router.setParams({ focus: undefined });
  }, [focusSearch, inputRef]);

  const state: StationListState = (() => {
    if (permission === 'off' && !center) return 'location-off';
    if (first.data === undefined && !first.error) return 'loading';
    if (first.error && !first.data) return 'error';
    if (!stations.length) return 'empty';
    return 'ready';
  })();

  const loadMore = async () => {
    if (state !== 'ready' || !center || !key || loadingMore || !hasMore) return;

    const page = (extra?.page ?? 1) + 1;
    setLoadingMore(true);
    try {
      const items = await stationsApi.searchStations({
        center,
        search,
        page,
        limit: STATIONS_PAGE_SIZE,
      });
      if (latestKey.current !== key) return;

      setMore(prev => ({
        key,
        items: prev && prev.key === key ? appendPage(prev.items, items) : items,
        page,
        hasMore: hasMorePages(items.length, STATIONS_PAGE_SIZE),
      }));
    } catch {
      if (latestKey.current === key) toast.error(LIST_COPY.loadMoreError);
    } finally {
      setLoadingMore(false);
    }
  };

  // Reloads every page already on screen, so the list keeps its length and scroll position.
  const reloadQuietly = async () => {
    if (!center || !key) return;

    void first.refetch();
    if (!extra) return;

    try {
      const pages = await Promise.all(
        Array.from({ length: extra.page - 1 }, (_, i) =>
          stationsApi.searchStations({ center, search, page: i + 2, limit: STATIONS_PAGE_SIZE }),
        ),
      );
      const items = pages.reduce(appendPage, []);
      const hasMoreNow = hasMorePages(pages.at(-1)?.length ?? 0, STATIONS_PAGE_SIZE);
      setMore(prev => (prev === extra ? { ...extra, items, hasMore: hasMoreNow } : prev));
    } catch (error) {
      log.warn('station list reload failed', { error: String(error) });
    }
  };

  useRefocus(() => void reloadQuietly());

  const refresh = async () => {
    if (refreshing || !key) return;

    setRefreshing(true);
    try {
      setMore(null);
      await first.refetch();
    } finally {
      setRefreshing(false);
    }
  };

  return {
    state,
    stations,
    error: first.error,
    query,
    search,
    loadingMore,
    refreshing,
    setQuery,
    clearSearch: () => setQuery(''),
    loadMore,
    retry: () => void first.refetch(),
    refresh,
    enableLocation: locate,
    openDirections: openStationDirections,
    openStation: (stationId: string) => {
      const card = stations.find(station => station.id === stationId);
      prefetchStation(stationId, card ? toStationSeed(card) : null);
      router.push({ pathname: '/(app)/station/[stationId]', params: { stationId } });
    },
  };
};
