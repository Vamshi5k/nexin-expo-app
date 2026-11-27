import { useCallback, useEffect, useRef, useState } from 'react';

import { useFocusEffect } from 'expo-router';

import { sortVehicles, vehiclesApi, type Vehicle } from '@/features/vehicles';

import { useRequest } from '@/core/request';
import { toast } from '@/shared/utils/toast';

import { CHARGING_COPY } from '../constants/charging.constants';

const loadVehicles = async () => sortVehicles(await vehiclesApi.getVehicles());

// The vehicle being charged, which sizes the battery estimates: the primary one until the
// driver picks another. Reloads when the screen comes back (e.g. after adding a vehicle).
export const useChargingVehicle = () => {
  const request = useRequest(loadVehicles);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const firstFocus = useRef(true);
  const { refetch, error } = request;

  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      void refetch();
    }, [refetch]),
  );

  useEffect(() => {
    if (error) toast.error(CHARGING_COPY.vehiclesError);
  }, [error]);

  const vehicles: Vehicle[] = request.data ?? [];
  const vehicle =
    vehicles.find(item => item.id === pickedId) ??
    vehicles.find(item => item.isPrimary) ??
    vehicles[0] ??
    null;

  return {
    vehicles,
    vehicle,
    loading: !request.data && request.loading,
    sheetOpen,
    openSheet: () => setSheetOpen(true),
    closeSheet: () => setSheetOpen(false),
    pick: (item: Vehicle) => {
      setPickedId(item.id);
      setSheetOpen(false);
    },
  };
};
