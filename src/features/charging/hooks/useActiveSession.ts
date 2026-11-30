import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { useKeepAwake } from 'expo-keep-awake';
import { router, useFocusEffect } from 'expo-router';

import { useAuth } from '@/features/auth';

import { getErrorMessage } from '@/core/api';
import { useRequest } from '@/core/request';

import { useRunningSessions } from './useRunningSessions';
import { useSocket } from './useSocket';
import { useSocketEvent } from './useSocketEvent';
import { useStopCharging } from './useStopCharging';
import { chargingApi } from '../api/charging.api';
import { CHARGING_HREF } from '../constants/charging.constants';
import { SESSION_POLL_MS } from '../constants/protocol.constants';
import { readSessionLimit, removeSessionLimit } from '../utils/sessionLimit';

const TICK_MS = 1_000;

export type SessionChip = 'charging' | 'reconnecting' | 'stopping' | 'completed' | 'stopped';

export const useActiveSession = (sessionId: string) => {
  // Deactivating after the app's activity is gone (closed mid-session) rejects; that is fine.
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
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
  const { user } = useAuth();
  // The limit chosen on Charging Summary, saved when the start succeeded (null if started elsewhere).
  const limit = useMemo(() => readSessionLimit(sessionId), [sessionId]);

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
    limit,
    walletPaise: user?.walletBalancePaise ?? null,
    chip: chipFor(session?.state ?? null, live, connected, stop.phase),
    backToMap: () => router.replace(CHARGING_HREF.map),
    // TODO(phase-6b): step 5 shows the Session Summary first, then forgets the limit.
    done: () => {
      removeSessionLimit(sessionId);
      router.replace(CHARGING_HREF.map);
    },
    goBack: () => {
      if (router.canGoBack()) router.back();
      else router.replace(CHARGING_HREF.map);
    },
  };
};

function chipFor(
  state: string | null,
  live: boolean,
  connected: boolean,
  stopPhase: string,
): SessionChip {
  if (stopPhase === 'stopping' || stopPhase === 'slow') return 'stopping';
  if (live) return connected ? 'charging' : 'reconnecting';
  if (state === 'failed') return 'stopped';
  return 'completed';
}
