import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';

import { useAuth } from '@/features/auth';

import { useSessionData } from '@/core/request';

import { useSocketEvent } from './useSocketEvent';
import { chargingApi } from '../api/charging.api';
import { RUNNING_STALE_MS } from '../constants/charging.constants';
import type { RunningSession } from '../types/charging.types';
import { pruneSessionLimits } from '../utils/sessionLimit';

type RunningSessionsContextType = {
  sessions: RunningSession[];
  reload: () => void;
  reloadIfStale: () => void;
  markEnded: (sessionId: string) => void;
};

const RunningSessionsContext = createContext<RunningSessionsContextType | undefined>(undefined);

// The consumer's running sessions, per account: loaded on sign-in, when the app comes back,
// on the charger's start and stop events, and (if stale) when the user moves between screens.
export const RunningSessionsProvider = ({ children }: { children: ReactNode }) => {
  const { mode, user } = useAuth();
  const signedIn = mode === 'consumer' && !!user;
  const running = useSessionData(chargingApi.getLiveSessions);
  const { load } = running;
  const loadedAt = useRef(0);
  // Sessions this app saw end; hidden even if the server still lists them for a while. Session
  // ids are unique, so the set needn't reset between accounts.
  const [ended, setEnded] = useState<ReadonlySet<string>>(() => new Set());

  const reload = useCallback(() => {
    if (!signedIn) return;
    loadedAt.current = Date.now();
    void load().catch(() => undefined);
  }, [signedIn, load]);

  const reloadIfStale = useCallback(() => {
    if (Date.now() - loadedAt.current >= RUNNING_STALE_MS) reload();
  }, [reload]);

  // Saved limits of sessions that never got a summary (app killed, other device) expire.
  useEffect(() => pruneSessionLimits(), []);

  useEffect(() => {
    if (signedIn) reload();
    else loadedAt.current = 0;
  }, [signedIn, reload]);

  const markEnded = useCallback(
    (sessionId: string) => {
      setEnded(current => (current.has(sessionId) ? current : new Set(current).add(sessionId)));
      reload();
    },
    [reload],
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') reload();
    });
    return () => sub.remove();
  }, [reload]);

  useSocketEvent('StartTransaction', reload);
  useSocketEvent('StopTransaction', reload);

  const sessions = useMemo(
    () => (signedIn ? (running.data ?? []).filter(item => !ended.has(item.sessionId)) : []),
    [signedIn, running.data, ended],
  );
  const value = useMemo(
    () => ({ sessions, reload, reloadIfStale, markEnded }),
    [sessions, reload, reloadIfStale, markEnded],
  );

  return (
    <RunningSessionsContext.Provider value={value}>{children}</RunningSessionsContext.Provider>
  );
};

export const useRunningSessions = () => {
  const context = useContext(RunningSessionsContext);
  if (!context) throw new Error('useRunningSessions must be used inside RunningSessionsProvider');
  return context;
};
