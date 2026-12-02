import { useEffect, useState } from 'react';

import { router, usePathname } from 'expo-router';

import { useRunningSessions } from './useRunningSessions';
import { CHARGING_HREF } from '../constants/charging.constants';
import type { RunningSession } from '../types/charging.types';
import { showResumeBar, type ResumePlacement } from '../utils/resume';
import { elapsed, limitView } from '../utils/session';
import { readSessionLimit } from '../utils/sessionLimit';

const TICK_MS = 1_000;

export type ResumeCard = {
  sessionId: string;
  stationName: string | null;
  elapsed: string | null;
  spentPaise: number | null;
  progress: number | null;
};

const toCard = ({ sessionId, session }: RunningSession, now: number): ResumeCard => {
  if (!session) {
    return { sessionId, stationName: null, elapsed: null, spentPaise: null, progress: null };
  }

  const view = limitView(session, readSessionLimit(sessionId));
  return {
    sessionId,
    stationName: session.stationName || null,
    elapsed: session.startedAt ? elapsed(session.startedAt, now) : null,
    spentPaise: session.spentPaise,
    progress: view.metric !== 'none' ? view.progress : null,
  };
};

export const useResumeCharging = (placement: ResumePlacement) => {
  const pathname = usePathname();
  const { sessions, reloadIfStale } = useRunningSessions();
  const here = showResumeBar(pathname, placement);
  const visible = here && sessions.length > 0;
  const [now, setNow] = useState(() => Date.now());
  const ticking = sessions.some(item => item.session?.startedAt);

  useEffect(() => {
    if (here) reloadIfStale();
  }, [here, pathname, reloadIfStale]);

  // The timers tick on the device; amounts and progress refresh with the list.
  useEffect(() => {
    if (!visible || !ticking) return;
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, [visible, ticking]);

  const open = (sessionId: string) => {
    router.push({ pathname: CHARGING_HREF.session, params: { sessionId } });
  };

  return {
    visible,
    cards: sessions.map(item => toCard(item, now)),
    open,
  };
};
