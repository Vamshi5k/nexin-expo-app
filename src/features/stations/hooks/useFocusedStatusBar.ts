import { useCallback } from 'react';

import { useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';

import { useTheme } from '@/shared/theme';

// A <StatusBar> here stayed in force under the screens pushed on top, so it is set on focus.
export const useFocusedStatusBar = (overPhoto: boolean) => {
  const t = useTheme();
  const page = t.scheme === 'dark' ? 'light' : 'dark';
  const style = overPhoto ? 'light' : page;

  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle(style, true);
      return () => setStatusBarStyle(page, true);
    }, [style, page]),
  );
};
