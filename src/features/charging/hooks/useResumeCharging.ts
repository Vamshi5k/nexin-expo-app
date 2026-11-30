import { useEffect } from 'react';

import { router, usePathname } from 'expo-router';

import { useRunningSessions } from './useRunningSessions';
import { CHARGING_HREF } from '../constants/charging.constants';
import { showResumeBar, type ResumePlacement } from '../utils/resume';

export const useResumeCharging = (placement: ResumePlacement) => {
  const pathname = usePathname();
  const { sessions, reloadIfStale } = useRunningSessions();
  const here = showResumeBar(pathname, placement);

  useEffect(() => {
    if (here) reloadIfStale();
  }, [here, pathname, reloadIfStale]);

  const open = () => {
    const [only] = sessions;
    if (sessions.length === 1 && only) {
      router.push({ pathname: CHARGING_HREF.session, params: { sessionId: only.sessionId } });
      return;
    }
    router.push({ pathname: CHARGING_HREF.history, params: { filter: 'active' } });
  };

  return { visible: here && sessions.length > 0, count: sessions.length, open };
};
