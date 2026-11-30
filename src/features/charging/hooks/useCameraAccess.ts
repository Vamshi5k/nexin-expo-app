import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';

import { log } from '@/core/log';
import { checkPermission, requestPermission, type PermissionResult } from '@/core/permissions';

// null while the first check runs. 'denied' still allows asking (first time included).
export const useCameraAccess = () => {
  const [status, setStatus] = useState<PermissionResult | null>(null);
  const [pending, setPending] = useState(false);

  // Check now, and again whenever the user comes back from Settings.
  useEffect(() => {
    let alive = true;
    const check = async () => {
      const result = await checkPermission('camera').catch(() => 'denied' as const);
      if (alive) setStatus(result);
    };

    void check();
    const sub = AppState.addEventListener('change', s => {
      if (s === 'active') void check();
    });
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);

  const allow = useCallback(async () => {
    if (pending) return;
    if (status === 'blocked') {
      void Linking.openSettings();
      return;
    }

    setPending(true);
    try {
      setStatus(await requestPermission('camera'));
    } catch (error) {
      log.warn('camera permission request failed', { error: String(error) });
    } finally {
      setPending(false);
    }
  }, [pending, status]);

  return { status, pending, allow: () => void allow() };
};
