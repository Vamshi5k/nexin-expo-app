import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { usePathname } from 'expo-router';

import { log } from '@/core/log';
import { useAction, useRequest } from '@/core/request';
import { toast } from '@/shared/utils/toast';

import { appUpdateApi } from '../api/appUpdate.api';
import { BUSY_ROUTES, UPDATE_COPY } from '../constants/appUpdate.constants';

// Ask the store again when the app comes back after this long.
const RECHECK_MS = 60 * 60 * 1000;

// Checks the store on launch and when the app returns (at most hourly). An optional update is
// offered once per run; a forced one stays. It waits while a session or payment is on screen.
export const useAppUpdate = () => {
  const pathname = usePathname();
  const request = useRequest(appUpdateApi.check);
  const [dismissed, setDismissed] = useState(false);
  const lastCheck = useRef(0);
  const start = useAction(appUpdateApi.start);
  const { refetch, error } = request;
  const update = request.data?.available ? request.data : null;

  useEffect(() => {
    lastCheck.current = Date.now();
    const sub = AppState.addEventListener('change', state => {
      if (state !== 'active' || Date.now() - lastCheck.current < RECHECK_MS) return;
      lastCheck.current = Date.now();
      void refetch();
    });
    return () => sub.remove();
  }, [refetch]);

  // Builds not installed from Google Play can't ask it; that's expected, not a failure.
  useEffect(() => {
    if (error) log.info('update check skipped', { error: String(error) });
  }, [error]);

  const busy = BUSY_ROUTES.some(route => route.test(pathname));
  const forced = update?.forced ?? false;

  return {
    open: !!update && !busy && (forced || !dismissed),
    version: update?.version ?? null,
    forced,
    starting: start.isPending,
    later: () => {
      if (!forced) setDismissed(true);
    },
    updateNow: async () => {
      if (start.isPending) return;

      try {
        await start.run(forced);
      } catch {
        toast.error(UPDATE_COPY.storeError);
      }
    },
  };
};
