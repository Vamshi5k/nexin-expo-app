import { useCallback, useState } from 'react';
import { Linking, Platform, Share } from 'react-native';

import * as Clipboard from 'expo-clipboard';
import * as ExpoLinking from 'expo-linking';
import { router } from 'expo-router';

import { getErrorMessage } from '@/core/api';
import { brand } from '@/core/config';
import { useRequest } from '@/core/request';
import { toast } from '@/shared/utils/toast';

import { useDirections } from './useDirections';
import { useUserLocation } from './useUserLocation';
import { stationsApi } from '../api/stations.api';
import {
  connectorBusy,
  DETAILS_COPY,
  DETAILS_HREF,
  MAX_ETA_KM,
} from '../constants/stations.constants';
import type { Charger, Connector } from '../types/stations.types';
import { canStartCharging, sortChargers } from '../utils/connector';
import { distanceKm, formatEta } from '../utils/geo';
import { shareMessage } from '../utils/share';
import { fetchStation, peekStation } from '../utils/stationCache';

// Android 13+ shows its own clipboard confirmation; a toast on top would say it twice.
const SYSTEM_COPY_NOTICE = Platform.OS === 'android' && Number(Platform.Version) >= 33;

const copyText = (value: string, done: string) =>
  Clipboard.setStringAsync(value)
    .then(() => {
      if (!SYSTEM_COPY_NOTICE) toast.success(done);
    })
    .catch((error: unknown) => toast.error(getErrorMessage(error)));

export const useStationDetails = (stationId: string) => {
  const loadDetails = useCallback(() => fetchStation(stationId), [stationId]);
  const details = useRequest(loadDetails);
  // Shown until the request lands: the tapped card's data, or this station from an earlier visit.
  const [cached] = useState(() => peekStation(stationId));
  const favourites = useRequest(stationsApi.getFavouriteIds);
  const { location } = useUserLocation();
  const directions = useDirections();

  const [refreshing, setRefreshing] = useState(false);
  const [favouriteOverride, setFavouriteOverride] = useState<boolean | null>(null);
  const [savingFavourite, setSavingFavourite] = useState(false);

  const station = details.data ?? cached?.station ?? null;
  // Only the card's data so far: chargers, photos and info are still loading.
  const partial = !details.data && !!cached && !cached.full;
  const isFavourite = favouriteOverride ?? favourites.data?.includes(stationId) ?? false;
  const distance = station && location ? distanceKm(location, station) : null;
  const chargers = station ? sortChargers(station.chargers) : [];

  const refresh = async () => {
    if (refreshing) return;

    setRefreshing(true);
    await Promise.all([details.refetch(), favourites.refetch()]);
    setRefreshing(false);
  };

  // Optimistic: the heart flips at once and flips back if the server says no.
  const toggleFavourite = async () => {
    if (savingFavourite) return;

    const next = !isFavourite;
    setFavouriteOverride(next);
    setSavingFavourite(true);
    try {
      await stationsApi.setFavourite(stationId, next);
      toast.success(next ? DETAILS_COPY.added : DETAILS_COPY.removed);
    } catch (error) {
      setFavouriteOverride(!next);
      toast.error(getErrorMessage(error));
    } finally {
      setSavingFavourite(false);
    }
  };

  const share = () => {
    if (!station) return;

    const message = shareMessage(station, {
      appUrl: ExpoLinking.createURL(`station/${station.id}`),
      webDomain: brand.deepLinkDomains[0] ?? null,
    });
    Share.share({ message }).catch(() => toast.error(DETAILS_COPY.shareError));
  };

  const copyAddress = () => {
    if (!station?.address) return;
    void copyText(station.address, DETAILS_COPY.copied);
  };

  const copyChargerId = (charger: Charger) => {
    void copyText(charger.chargerId, DETAILS_COPY.chargerIdCopied);
  };

  const call = () => {
    if (!station?.phone) return;
    Linking.openURL(`tel:${station.phone}`).catch(() => toast.error(DETAILS_COPY.callError));
  };

  const openConnector = (charger: Charger, connector: Connector) => {
    if (!canStartCharging(connector.state)) {
      toast.info(connectorBusy(connector.label));
      return;
    }

    router.push({
      pathname: DETAILS_HREF.chargingSummary,
      // The charger endpoint takes the charger's database id, not its display id (as the old app).
      params: { stationId, chargerId: charger.id, connectorId: connector.connectorId },
    });
  };

  // A deep link opens this screen with nothing behind it; go to the map instead of nowhere.
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace(DETAILS_HREF.home);
  };

  return {
    station,
    chargers,
    loading: details.loading && !station,
    partial,
    error: station ? null : details.error,
    // The card's data is up but the rest failed to load.
    partialError: partial && !details.loading ? details.error : null,
    refreshing,
    copyAddress,
    copyChargerId,
    distance,
    eta: distance !== null && distance <= MAX_ETA_KM ? formatEta(distance) : null,
    isFavourite,
    retry: details.refetch,
    refresh,
    toggleFavourite,
    share,
    call,
    openConnector,
    goBack,
    directions,
    openDirections: () => {
      if (station) directions.open(station);
    },
  };
};
