import { useCallback, useEffect, useRef, useState } from 'react';

import { getErrorMessage } from '@/core/api';
import { log } from '@/core/log';
import { haptics } from '@/shared/utils/haptics';
import { toast } from '@/shared/utils/toast';

import { useSocketEvent } from './useSocketEvent';
import { chargingApi } from '../api/charging.api';
import { STOP_COPY } from '../constants/charging.constants';
import { CHARGING_LOG, STOP_POLL_MS, STOP_TIMEOUT_MS } from '../constants/protocol.constants';
import type { ActiveSession } from '../types/charging.types';

export type StopPhase = 'idle' | 'confirm' | 'stopping' | 'slow';

// Stop with a confirm step. While stopping it re-checks the session every 3 s; StopTransaction
// or a finished session ends it, and after 60 s it says it is slow and offers to send it again.
// The charger can also end the session on its own (limit, wallet, fault, unplugged).
export const useStopCharging = (session: ActiveSession | null, refetch: () => Promise<void>) => {
  const [phase, setPhaseState] = useState<StopPhase>('idle');
  const [endedByEvent, setEndedByEvent] = useState(false);
  const [stoppedByUser, setStoppedByUser] = useState(false);
  const phaseRef = useRef<StopPhase>('idle');
  const setPhase = useCallback((next: StopPhase) => {
    phaseRef.current = next;
    setPhaseState(next);
  }, []);

  const ended = endedByEvent || (!!session && session.state !== 'active');

  // StopTransaction's payload is unconfirmed (#34): any one ends the session, as in the old app,
  // and the reload shows the final numbers.
  useSocketEvent('StopTransaction', payload => {
    log.info(`${CHARGING_LOG} stop confirmed`, { sessionId: session?.sessionId, payload });
    if (phaseRef.current === 'idle' || phaseRef.current === 'confirm') {
      toast.info(STOP_COPY.stoppedByCharger);
    } else {
      haptics.success();
    }
    setEndedByEvent(true);
    setPhase('idle');
    void refetch();
  });

  useEffect(() => {
    if (ended && phaseRef.current !== 'idle') setPhase('idle');
  }, [ended, setPhase]);

  useEffect(() => {
    if (phase !== 'stopping' && phase !== 'slow') return;
    const poll = setInterval(() => void refetch(), STOP_POLL_MS);
    return () => clearInterval(poll);
  }, [phase, refetch]);

  useEffect(() => {
    if (phase !== 'stopping') return;
    const timer = setTimeout(() => setPhase('slow'), STOP_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [phase, setPhase]);

  const send = useCallback(async () => {
    if (!session?.transactionId || !session.chargerId) return;

    setPhase('stopping');
    try {
      await chargingApi.stopCharging(session.chargerId, session.transactionId);
      setStoppedByUser(true);
    } catch (error) {
      haptics.error();
      toast.error(getErrorMessage(error));
      setPhase('idle');
    }
  }, [session, setPhase]);

  return {
    phase,
    ended,
    // The driver's stop went through; the charger ending on its own leaves this false.
    stoppedByUser,
    canStop: !!session?.transactionId && !ended,
    ask: () => {
      if (phaseRef.current === 'idle' && !ended) setPhase('confirm');
    },
    cancel: () => {
      if (phaseRef.current === 'confirm') setPhase('idle');
    },
    confirm: () => {
      if (phaseRef.current === 'confirm') void send();
    },
    retry: () => {
      if (phaseRef.current === 'slow') void send();
    },
  };
};
