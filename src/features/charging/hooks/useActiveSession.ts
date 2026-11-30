import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { useKeepAwake } from 'expo-keep-awake';
import { router, useFocusEffect } from 'expo-router';

import { getErrorMessage } from '@/core/api';
import { useRequest } from '@/core/request';

import { useRunningSessions } from './useRunningSessions';
import { useSocket } from './useSocket';
import { useSocketEvent } from './useSocketEvent';
import { useStopCharging } from './useStopCharging';
import { chargingApi } from '../api/charging.api';
import { CHARGING_HREF } from '../constants/charging.constants';
import { SESSION_POLL_MS } from '../constants/protocol.constants';

const TICK_MS = 1_000;

// One live session: loaded on open, on focus, when the app comes back, on every meterValue,
// and every 15 s while the socket is down. The screen stays awake while it is open.
export const useActiveSession = (sessionId: string) => {
  useKeepAwake();
  const { join, connected } = useSocket();
  const load = useCallback(() => chargingApi.getSession(sessionId), [sessionId]);
  const request = useRequest(load, { enabled: !!sessionId });
  const { refetch } = request;
  const [refreshing, setRefreshing] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const firstFocus = useRef(true);
  const session = request.data ?? null;
  const stop = useStopCharging(session, refetch);
  const live = session?.state === 'active' && !stop.ended;
  const finished = !!session && !live && session.state !== 'unknown';
  const { markEnded } = useRunningSessions();

  // However it ended (Stop, the charger, a poll), the "Charging in progress" bar drops it now.
  useEffect(() => {
    if (finished) markEnded(sessionId);
  }, [finished, sessionId, markEnded]);

  useEffect(() => {
    if (sessionId) join(sessionId);
  }, [sessionId, join]);

  // meterValue's payload is unconfirmed (#34): it only triggers a reload, as in the old app.
  useSocketEvent('meterValue', () => {
    void refetch();
  });

  useEffect(() => {
    if (connected || !live) return;
    const timer = setInterval(() => void refetch(), SESSION_POLL_MS);
    return () => clearInterval(timer);
  }, [connected, live, refetch]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') void refetch();
    });
    return () => sub.remove();
  }, [refetch]);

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
    if (!live) return;
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, [live]);

  const refresh = async () => {
    if (refreshing) return;

    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  return {
    session,
    stop,
    // StopTransaction can land before the session's status catches up.
    state: session && stop.ended && session.state === 'active' ? 'completed' : session?.state,
    live,
    loading: !session && request.loading,
    failed: !session && !request.loading && !!request.error,
    errorMessage: getErrorMessage(request.error),
    retry: () => void refetch(),
    refreshing,
    refresh: () => void refresh(),
    connected,
    now: live ? now : (session?.startedAt ?? now),
    backToMap: () => router.replace(CHARGING_HREF.map),
    goBack: () => {
      if (router.canGoBack()) router.back();
      else router.replace(CHARGING_HREF.map);
    },
  };
};
