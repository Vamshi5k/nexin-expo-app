import { useCallback } from 'react';

import { useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';

import { useTheme } from '@/shared/theme';

// Light status bar content over a dark hero while the screen is focused; the page style after.
// A <StatusBar> would stay in force under screens pushed on top.
export const useLightStatusBar = () => {
  const t = useTheme();
  const page = t.scheme === 'dark' ? 'light' : 'dark';

  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light', true);
      return () => setStatusBarStyle(page, true);
    }, [page]),
  );
};
