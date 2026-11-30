import { useCallback, useState } from 'react';

import { useFocusEffect } from 'expo-router';

import { getErrorMessage } from '@/core/api';
import { useRequest } from '@/core/request';
import { toast } from '@/shared/utils/toast';

import { stationsApi } from '../api/stations.api';
import { DETAILS_COPY } from '../constants/stations.constants';

// The server's favourites with taps applied on top until the next sync, which runs on every
// focus because a heart may have changed on another screen.
export const useFavouriteToggle = () => {
  const favourites = useRequest(stationsApi.getFavouriteIds);
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const { refetch } = favourites;

  const sync = useCallback(async () => {
    await refetch();
    setOverrides({});
  }, [refetch]);

  useFocusEffect(
    useCallback(() => {
      void sync();
    }, [sync]),
  );

  const isFavourite = (stationId: string) =>
    overrides[stationId] ?? favourites.data?.includes(stationId) ?? false;

  const toggleFavourite = async (stationId: string) => {
    if (saving) return;

    const next = !isFavourite(stationId);
    setOverrides(prev => ({ ...prev, [stationId]: next }));
    setSaving(stationId);
    try {
      await stationsApi.setFavourite(stationId, next);
      toast.success(next ? DETAILS_COPY.added : DETAILS_COPY.removed);
    } catch (error) {
      setOverrides(prev => ({ ...prev, [stationId]: !next }));
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(null);
    }
  };

  return { isFavourite, toggleFavourite, sync };
};
