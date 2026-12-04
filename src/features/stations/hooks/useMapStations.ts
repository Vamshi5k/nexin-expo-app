import { useCallback, useEffect, useMemo, useRef } from 'react';

import { useRequest } from '@/core/request';
import { toast } from '@/shared/utils/toast';

import { useRefocus } from './useRefocus';
import { stationsApi } from '../api/stations.api';
import { ERROR_TOAST_COOLDOWN_MS, MAP_COPY, NEARBY_LIMIT } from '../constants/stations.constants';
import type { Coordinates, StationFilters } from '../types/stations.types';
import { withNearbyStatus } from '../utils/status';

// `enabled` holds the nearby list back until the map knows where the user is, so it loads once.
export const useMapStations = (center: Coordinates, filters: StationFilters, enabled = true) => {
  const { latitude, longitude } = center;

  const loadPins = useCallback(() => stationsApi.getLocations(filters), [filters]);
  const loadNearby = useCallback(
    () => stationsApi.getNearby({ latitude, longitude }, filters, NEARBY_LIMIT),
    [latitude, longitude, filters],
  );

  const pins = useRequest(loadPins);
  const nearby = useRequest(loadNearby, { enabled });

  const failed = Boolean(pins.error || nearby.error);
  const lastToastAt = useRef(0);

  useEffect(() => {
    if (!failed) return;

    const now = Date.now();
    if (now - lastToastAt.current < ERROR_TOAST_COOLDOWN_MS) return;

    lastToastAt.current = now;
    toast.error(MAP_COPY.loadError);
  }, [failed]);

  const { refetch: refetchPins } = pins;
  const { refetch: refetchNearby } = nearby;

  const retry = useCallback(async () => {
    await Promise.all([refetchPins(), refetchNearby()]);
  }, [refetchPins, refetchNearby]);

  useRefocus(() => {
    void refetchPins();
    if (enabled) void refetchNearby();
  });

  const nearbyList = useMemo(() => nearby.data ?? [], [nearby.data]);
  const pinList = useMemo(
    () => withNearbyStatus(pins.data ?? [], nearbyList),
    [pins.data, nearbyList],
  );

  return {
    pins: pinList,
    nearby: nearbyList,
    // A reload keeps the stations on screen.
    loadingNearby: !enabled || (nearby.loading && !nearby.data),
    failed,
    retry,
  };
};
