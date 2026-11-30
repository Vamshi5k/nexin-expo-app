import { useCallback, useEffect, useRef, useState } from 'react';

import { router, useFocusEffect } from 'expo-router';

import { openLegal, useAuth } from '@/features/auth';
import { useClientConfig } from '@/features/client-config';
import { canStartCharging } from '@/features/stations';
import { WALLET_HREF } from '@/features/wallet';

import { getErrorMessage } from '@/core/api';
import { brand } from '@/core/config';
import { useRequest } from '@/core/request';
import { formatPaise, rupeesToPaise } from '@/shared/utils/money';
import { toast } from '@/shared/utils/toast';

import { useChargeInput } from './useChargeInput';
import { useChargingVehicle } from './useChargingVehicle';
import { useSocket } from './useSocket';
import { useSocketEvent } from './useSocketEvent';
import { useStartCharging } from './useStartCharging';
import { chargingApi, isChargerNotFound } from '../api/charging.api';
import {
  CHARGING_COPY,
  CHARGING_HREF,
  START_CHARGING_ENABLED,
} from '../constants/charging.constants';
import { belowMinimum, topUpFor } from '../utils/pricing';
import { startBody } from '../utils/start';

type ChargingSummaryParams = { chargerId?: string; connectorId?: string };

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
  const [refreshing, setRefreshing] = useState(false);
  const firstFocus = useRef(true);
  const { refetch } = charger;
  const { join } = useSocket();
  const displayId = charger.data?.chargerId ?? null;
  const starter = useStartCharging(displayId);

  // The charger's room carries its `status` events (connector state), as in the old app.
  useEffect(() => {
    if (displayId) join(displayId);
  }, [displayId, join]);

  useSocketEvent('status', () => {
    void refetch();
  });

  // Confirmed by the charger and the session id known (either can arrive first): go live.
  const { phase: startPhase, sessionId: startedId, close: closeStarter } = starter;
  useEffect(() => {
    if (startPhase !== 'started' || !startedId) return;
    closeStarter();
    router.replace({ pathname: CHARGING_HREF.session, params: { sessionId: startedId } });
  }, [startPhase, startedId, closeStarter]);

  // Fresh balance on every visit, e.g. back from Add Money.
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
    if (!START_CHARGING_ENABLED || !charger.data) {
      toast.info(CHARGING_COPY.startSoon);
      return;
    }

    const { mode, estimate, inputs } = input;
    starter.begin(
      startBody({
        connectorId: charger.data.connectorId,
        mode,
        estimate,
        battery: inputs.battery,
      }),
      {
        mode,
        connectorId: charger.data.connectorId,
        limit:
          mode === 'amount'
            ? estimate.totalPaise
            : mode === 'energy'
              ? Math.round(estimate.kwh * 100) / 100
              : inputs.battery.end,
      },
    );
  };

  const closePreparing = () => {
    const started = starter.phase === 'started';
    starter.close();
    if (started) void refetch();
  };

  // Pull to refresh: connector status, balance and vehicles together.
  const refresh = async () => {
    if (refreshing || !complete) return;

    setRefreshing(true);
    await Promise.all([refetch(), loadUser().catch(() => undefined), vehicle.refresh()]);
    setRefreshing(false);
  };

  const topUpPaise = topUpFor(shortfallPaise, rupeesToPaise(brand.minTopUpRupees));

  return {
    charger: charger.data ?? null,
    loading: complete && !charger.data && charger.loading,
    failed: complete && !charger.data && !charger.loading && !!charger.error,
    notFound: isChargerNotFound(charger.error),
    missing: !complete,
    errorMessage: getErrorMessage(charger.error),
    retry: () => void refetch(),
    refreshing,
    refresh: () => void refresh(),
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
    preparing: {
      phase: starter.phase,
      error: starter.error,
      secondsLeft: starter.secondsLeft,
      chargerId: displayId ?? '',
      chargerLine: [charger.data?.stationName, displayId, formatPaise(totalPaise)]
        .filter(Boolean)
        .join(' · '),
      retry: starter.retry,
      keepWaiting: starter.keepWaiting,
      close: closePreparing,
    },
    help: supportUrl ? () => void openLegal(supportUrl) : undefined,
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
