import { useCallback, useRef, useState } from 'react';

import { router, useFocusEffect } from 'expo-router';

import { openLegal, useAuth } from '@/features/auth';
import { useClientConfig } from '@/features/client-config';
import { canStartCharging } from '@/features/stations';
import { WALLET_HREF } from '@/features/wallet';

import { getErrorMessage } from '@/core/api';
import { brand } from '@/core/config';
import { useRequest } from '@/core/request';
import { rupeesToPaise } from '@/shared/utils/money';
import { toast } from '@/shared/utils/toast';

import { useChargeInput } from './useChargeInput';
import { useChargingVehicle } from './useChargingVehicle';
import { chargingApi } from '../api/charging.api';
import { CHARGING_COPY, START_CHARGING_ENABLED } from '../constants/charging.constants';
import { belowMinimum, topUpFor } from '../utils/pricing';

type ChargingSummaryParams = { chargerId?: string; connectorId?: string };

// Charging Summary (BLUEPRINT C2): the charger and connector, the vehicle, how much to charge,
// the estimate with GST, and Start, which checks the wallet first.
export const useChargingSummary = ({ chargerId, connectorId }: ChargingSummaryParams) => {
  const { user, loadUser } = useAuth();
  const supportUrl = useClientConfig().links.support;
  const complete = !!chargerId && !!connectorId;
  const load = useCallback(
    () => chargingApi.getCharger(chargerId ?? '', connectorId ?? ''),
    [chargerId, connectorId],
  );
  const charger = useRequest(load, { enabled: complete });
  const vehicle = useChargingVehicle();
  const input = useChargeInput({
    isDc: charger.data?.isDc ?? false,
    ratePaise: charger.data?.ratePaise ?? 0,
    gstPercent: charger.data?.gstPercent ?? 0,
    capacityKwh: vehicle.vehicle?.capacityKwh ?? null,
  });
  const [shortfallOpen, setShortfallOpen] = useState(false);
  const firstFocus = useRef(true);
  const { refetch } = charger;

  // A fresh balance on every visit; back from Add Money the connector may have changed too.
  useFocusEffect(
    useCallback(() => {
      void loadUser().catch(() => undefined);
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      void refetch();
    }, [loadUser, refetch]),
  );

  const balancePaise = user?.walletBalancePaise ?? 0;
  const totalPaise = input.estimate.totalPaise;
  const startable = !!charger.data && canStartCharging(charger.data.connectorState);
  const shortfallPaise = Math.max(0, totalPaise - balancePaise);
  const minPaise = rupeesToPaise(brand.minChargeRupees);
  const tooLittle = belowMinimum(totalPaise, minPaise);

  const start = () => {
    if (!startable || totalPaise <= 0 || tooLittle) return;
    if (shortfallPaise > 0) {
      setShortfallOpen(true);
      return;
    }
    if (!START_CHARGING_ENABLED) toast.info(CHARGING_COPY.startSoon);
  };

  const topUpPaise = topUpFor(shortfallPaise, rupeesToPaise(brand.minTopUpRupees));

  return {
    charger: charger.data ?? null,
    loading: complete && !charger.data && charger.loading,
    failed: complete && !charger.data && !charger.loading && !!charger.error,
    missing: !complete,
    errorMessage: getErrorMessage(charger.error),
    retry: () => void refetch(),
    ...input,
    vehicle,
    balancePaise,
    startable,
    canStart: startable && totalPaise > 0 && !tooLittle,
    minPaise,
    tooLittle,
    start,
    shortfallOpen,
    shortfallPaise,
    topUpPaise,
    closeShortfall: () => setShortfallOpen(false),
    help: supportUrl ? () => void openLegal(supportUrl) : undefined,
    // Add money from the footer: the missing amount when there is one, else an empty form.
    addMoney: () =>
      router.push(
        shortfallPaise > 0
          ? {
              pathname: WALLET_HREF.add,
              params: { amount: String(topUpPaise / 100), source: 'charging' },
            }
          : WALLET_HREF.add,
      ),
    topUp: () => {
      setShortfallOpen(false);
      router.push({
        pathname: WALLET_HREF.add,
        params: { amount: String(topUpPaise / 100), source: 'charging' },
      });
    },
  };
};
