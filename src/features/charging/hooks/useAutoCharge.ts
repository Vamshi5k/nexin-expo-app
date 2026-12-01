import { useEffect, useState } from 'react';

import { router } from 'expo-router';

import { sortVehicles, vehiclesApi, type Vehicle } from '@/features/vehicles';

import { getErrorMessage } from '@/core/api';
import { useAction, useRequest } from '@/core/request';
import { toast } from '@/shared/utils/toast';

import { chargingApi } from '../api/charging.api';
import { AUTO_CHARGE_COPY, CHARGING_HREF } from '../constants/charging.constants';
import type { ActiveSession } from '../types/charging.types';
import { canLinkAutoCharge } from '../utils/autoCharge';

const loadVehicles = async () => sortVehicles(await vehiclesApi.getVehicles());

// Active Charging's "Add Vehicle Auto Charge": links the MAC the charger read to one of the
// driver's vehicles. The list loads each time the sheet opens, so it is never stale.
export const useAutoCharge = (session: ActiveSession | null, onLinked: () => void) => {
  const [open, setOpen] = useState(false);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const request = useRequest(loadVehicles, { enabled: open });
  const link = useAction(chargingApi.linkAutoCharge);
  const vehicles: Vehicle[] = request.data ?? [];
  const picked = vehicles.find(vehicle => vehicle.id === pickedId) ?? null;
  const macId = session?.macId ?? null;

  useEffect(() => {
    if (open && request.error) toast.error(AUTO_CHARGE_COPY.vehiclesError);
  }, [open, request.error]);

  const confirm = async () => {
    if (link.isPending || !macId) return;
    if (!picked) {
      toast.error(AUTO_CHARGE_COPY.pickFirst);
      return;
    }
    if (!picked.modelId) {
      toast.error(AUTO_CHARGE_COPY.noVehicle);
      return;
    }

    try {
      await link.run(picked.id, {
        modelId: picked.modelId,
        regNo: picked.regNo,
        macId,
        maxAmountRupees: picked.maxAmountRupees,
      });
    } catch (error) {
      toast.error(getErrorMessage(error));
      return;
    }

    toast.success(AUTO_CHARGE_COPY.enabled);
    setOpen(false);
    onLinked();
  };

  return {
    available: canLinkAutoCharge(session),
    open,
    vehicles,
    loading: open && !request.data && request.loading,
    pickedId,
    picked,
    linking: link.isPending,
    show: () => {
      setPickedId(null);
      setOpen(true);
    },
    close: () => setOpen(false),
    pick: (vehicle: Vehicle) => setPickedId(vehicle.id),
    confirm: () => void confirm(),
    addNew: () => {
      if (!macId) return;

      setOpen(false);
      router.push({ pathname: CHARGING_HREF.autoCharge, params: { macId } });
    },
  };
};
