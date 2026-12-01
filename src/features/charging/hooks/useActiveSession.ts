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
  const limit = useMemo(() => readSessionLimit(sessionId), [sessionId]);

  const openSummary = useCallback(() => {
    removeSessionLimit(sessionId);
    router.replace({ pathname: CHARGING_HREF.sessionSummary, params: { sessionId } });
  }, [sessionId]);

  useEffect(() => {
    if (finished) markEnded(sessionId);
  }, [finished, sessionId, markEnded]);

  // The driver stopped it: straight to the summary once the server has the final numbers. A
  // charger that stops on its own stays here with Done, so the driver sees it ended.
  useEffect(() => {
    if (finished && stop.stoppedByUser) openSummary();
  }, [finished, stop.stoppedByUser, openSummary]);

  useEffect(() => {
    if (sessionId) join(sessionId);
  }, [sessionId, join]);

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
    done: openSummary,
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
