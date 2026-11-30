import { useEffect, useState } from 'react';

import { router, usePathname } from 'expo-router';

import { useRunningSessions } from './useRunningSessions';
import { CHARGING_HREF } from '../constants/charging.constants';
import { showResumeBar, type ResumePlacement } from '../utils/resume';
import { elapsed, limitView } from '../utils/session';
import { readSessionLimit } from '../utils/sessionLimit';

const TICK_MS = 1_000;

export const useResumeCharging = (placement: ResumePlacement) => {
  const pathname = usePathname();
  const { sessions, reloadIfStale } = useRunningSessions();
  const here = showResumeBar(pathname, placement);
  const visible = here && sessions.length > 0;
  const [now, setNow] = useState(() => Date.now());
  const only = sessions.length === 1 ? sessions[0] : undefined;
  const detail = only?.session ?? null;

  useEffect(() => {
    if (here) reloadIfStale();
  }, [here, pathname, reloadIfStale]);

  // The timer ticks on the device; the amount and progress refresh with the list.
  useEffect(() => {
    if (!visible || !detail?.startedAt) return;
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, [visible, detail?.startedAt]);

  const open = () => {
    if (only) {
      router.push({ pathname: CHARGING_HREF.session, params: { sessionId: only.sessionId } });
      return;
    }
    router.push({ pathname: CHARGING_HREF.history, params: { filter: 'active' } });
  };

  const view = detail ? limitView(detail, readSessionLimit(detail.sessionId)) : null;

  return {
    visible,
    count: sessions.length,
    stationName: detail?.stationName || null,
    elapsed: detail?.startedAt ? elapsed(detail.startedAt, now) : null,
    spentPaise: detail ? detail.spentPaise : null,
    progress: view && view.metric !== 'none' ? view.progress : null,
    open,
  };
};
