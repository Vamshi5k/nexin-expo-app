import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import type { BarcodeScanningResult } from 'expo-camera';
import { router, useFocusEffect, useNavigation } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';

import { useTheme } from '@/shared/theme';

import { haptics } from '@/shared/utils/haptics';
import { screenStatusBar } from '@/shared/utils/statusBar';

import { CHARGING_HREF, SCAN_SOURCE } from '../constants/charging.constants';
import { parseChargerQr } from '../utils/qr';

export type ScanPhase = 'scanning' | 'invalid';

export const useQrScanner = () => {
  const t = useTheme();
  const [phase, setPhase] = useState<ScanPhase>('scanning');
  const [torch, setTorch] = useState(false);
  const [focused, setFocused] = useState(true);
  // The camera reports the same code several times a second; only the first read counts.
  const locked = useRef(false);
  const page = t.scheme === 'dark' ? 'light' : 'dark';

  // The camera and torch stop whenever the screen is covered or closed.
  const navigation = useNavigation();

  // Light on the camera: iOS reads it from the screen's options.
  useEffect(() => {
    navigation.setOptions(screenStatusBar('light'));
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      setStatusBarStyle('light', true);
      return () => {
        setFocused(false);
        setTorch(false);
        setStatusBarStyle(page, true);
      };
    }, [page]),
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', s => {
      if (s !== 'active') setTorch(false);
    });
    return () => sub.remove();
  }, []);

  const onScan = useCallback(({ data }: BarcodeScanningResult) => {
    if (locked.current) return;
    locked.current = true;

    const qr = parseChargerQr(data);
    if (!qr.ok) {
      haptics.warning();
      setPhase('invalid');
      return;
    }

    haptics.success();
    setTorch(false);
    router.replace({
      pathname: CHARGING_HREF.summary,
      params: { chargerId: qr.chargerId, connectorId: qr.connectorId, from: SCAN_SOURCE },
    });
  }, []);

  const scanAgain = useCallback(() => {
    locked.current = false;
    setPhase('scanning');
  }, []);

  const toggleTorch = useCallback(() => setTorch(on => !on), []);

  const close = useCallback(() => {
    setTorch(false);
    if (router.canGoBack()) router.back();
    else router.replace(CHARGING_HREF.map);
  }, []);

  return {
    phase,
    torch,
    active: focused,
    scanning: focused && phase === 'scanning',
    onScan,
    scanAgain,
    toggleTorch,
    close,
  };
};
