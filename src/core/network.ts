import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import NetInfo, { useNetInfo, type NetInfoState } from '@react-native-community/netinfo';

import { API_URL } from './config';

// A short drop (a tunnel, switching Wi-Fi to mobile data) doesn't flash the offline screen.
export const OFFLINE_GRACE_MS = 3_000;
// While offline, check again this often (only while the app is in front).
export const OFFLINE_POLL_MS = 5_000;

// "Is the internet there" is asked of our own API: any HTTP answer, even a 404, means it is.
// No third-party URL is built into a white-label app.
export function configureReachability() {
  NetInfo.configure({
    reachabilityUrl: API_URL,
    reachabilityTest: async response => response.status > 0,
    reachabilityShortTimeout: OFFLINE_POLL_MS,
    reachabilityRequestTimeout: 10_000,
  });
}

// Wi-Fi with no internet behind it counts as offline; "not checked yet" (null) does not.
export const isOffline = (state: Pick<NetInfoState, 'isConnected' | 'isInternetReachable'>) =>
  state.isConnected === false || state.isInternetReachable === false;

export const useOnline = (): boolean | null => {
  const state = useNetInfo();
  if (isOffline(state)) return false;
  return state.isConnected;
};

// True once the app has been offline for the grace period. While it stays offline it checks
// again every few seconds, paused in the background, so it clears on its own when the
// connection comes back.
export const useOffline = (): boolean => {
  const online = useOnline();
  const down = online === false;
  const [graceOver, setGraceOver] = useState(false);
  const shown = down && graceOver;

  useEffect(() => {
    if (!down) return;
    const timer = setTimeout(() => setGraceOver(true), OFFLINE_GRACE_MS);
    return () => {
      clearTimeout(timer);
      setGraceOver(false);
    };
  }, [down]);

  useEffect(() => {
    if (!shown) return;

    let poll: ReturnType<typeof setInterval> | null = null;
    const stop = () => {
      if (poll) clearInterval(poll);
      poll = null;
    };
    const start = () => {
      stop();
      poll = setInterval(() => void NetInfo.refresh(), OFFLINE_POLL_MS);
    };

    if (AppState.currentState !== 'background') start();
    const sub = AppState.addEventListener('change', state => {
      if (state !== 'active') return stop();
      void NetInfo.refresh();
      start();
    });
    return () => {
      stop();
      sub.remove();
    };
  }, [shown]);

  return shown;
};

export async function recheckOnline(): Promise<boolean> {
  return !isOffline(await NetInfo.refresh());
}

export const OFFLINE_COPY = {
  title: 'No Connection',
  body: "You're offline. Check your Wi-Fi or mobile data and try again.",
  stillOffline: 'Still offline — check your settings',
  retry: 'Try Again',
  checking: 'Checking…',
} as const;
