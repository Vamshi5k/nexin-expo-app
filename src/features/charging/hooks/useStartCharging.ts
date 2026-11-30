import { useCallback, useEffect, useRef, useState } from 'react';

import { getErrorMessage } from '@/core/api';
import { log } from '@/core/log';
import { haptics } from '@/shared/utils/haptics';

import { useSocket } from './useSocket';
import { useSocketEvent } from './useSocketEvent';
import { chargingApi } from '../api/charging.api';
import { CHARGING_LOG, START_TIMEOUT_MS } from '../constants/protocol.constants';
import { saveSessionLimit, type SessionLimit } from '../utils/sessionLimit';
import type { StartBody } from '../utils/start';

export type StartPhase = 'idle' | 'starting' | 'waiting' | 'started' | 'failed' | 'timeout';

const TICK_MS = 1_000;

// POST /ocpp/start, then wait for the charger's StartTransaction on the socket. A failed request
// can be retried (nothing started); after a timeout the request was accepted and may still
// start, so it only offers to keep waiting, never a second start.
export const useStartCharging = (chargerId: string | null) => {
  const { join } = useSocket();
  const [phase, setPhaseState] = useState<StartPhase>('idle');
  const [error, setError] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [deadline, setDeadline] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const lastBody = useRef<StartBody | null>(null);
  const lastLimit = useRef<SessionLimit | null>(null);
  // Read after awaits and in socket handlers, so it changes together with the state.
  const phaseRef = useRef<StartPhase>('idle');
  const setPhase = useCallback((next: StartPhase) => {
    phaseRef.current = next;
    setPhaseState(next);
  }, []);

  const wait = useCallback(() => {
    const start = Date.now();
    setNow(start);
    setDeadline(start + START_TIMEOUT_MS);
    setPhase('waiting');
  }, [setPhase]);

  useEffect(() => {
    if (phase !== 'waiting') return;
    const timer = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= deadline) setPhase('timeout');
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [phase, deadline, setPhase]);

  // The payload's shape is unconfirmed (#34), so any StartTransaction while we wait counts,
  // as in the old app. The payload is logged by the socket provider.
  useSocketEvent('StartTransaction', payload => {
    if (!['starting', 'waiting', 'timeout'].includes(phaseRef.current)) return;
    log.info(`${CHARGING_LOG} start confirmed`, { sessionId, payload });
    haptics.success();
    setPhase('started');
  });

  const send = useCallback(
    async (body: StartBody, limit: SessionLimit) => {
      if (!chargerId) return;

      lastBody.current = body;
      lastLimit.current = limit;
      setError(null);
      setPhase('starting');
      try {
        const id = await chargingApi.startCharging(chargerId, body);
        setSessionId(id);
        saveSessionLimit(id, limit);
        join(id);
        // StartTransaction can beat the HTTP response on a fast charger.
        if (phaseRef.current === 'starting') wait();
      } catch (e) {
        haptics.error();
        setError(getErrorMessage(e));
        setPhase('failed');
      }
    },
    [chargerId, join, wait, setPhase],
  );

  const begin = useCallback(
    (body: StartBody, limit: SessionLimit) => {
      if (phaseRef.current !== 'idle') return;
      void send(body, limit);
    },
    [send],
  );

  const retry = useCallback(() => {
    if (phaseRef.current !== 'failed' || !lastBody.current || !lastLimit.current) return;
    void send(lastBody.current, lastLimit.current);
  }, [send]);

  const close = useCallback(() => {
    if (phaseRef.current === 'starting' || phaseRef.current === 'waiting') return;
    setPhase('idle');
    setError(null);
  }, [setPhase]);

  return {
    phase,
    open: phase !== 'idle',
    busy: phase === 'starting' || phase === 'waiting',
    error,
    sessionId,
    secondsLeft: Math.max(0, (deadline - now) / 1000),
    begin,
    retry,
    keepWaiting: wait,
    close,
  };
};
