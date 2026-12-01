import { useCallback, useEffect } from 'react';

import { useFocusEffect, useNavigation } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';

import { useTheme } from '@/shared/theme';

import { screenStatusBar } from '@/shared/utils/statusBar';

// A <StatusBar> here stayed in force under the screens pushed on top, so it is set on focus.
// iOS takes it from the screen's options, Android from the status bar module.
export const useFocusedStatusBar = (overPhoto: boolean) => {
  const t = useTheme();
  const navigation = useNavigation();
  const page = t.scheme === 'dark' ? 'light' : 'dark';
  const style = overPhoto ? 'light' : page;

  useEffect(() => {
    navigation.setOptions(screenStatusBar(style));
  }, [navigation, style]);

  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle(style, true);
      return () => setStatusBarStyle(page, true);
    }, [style, page]),
  );
};
