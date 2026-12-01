import { isExpoGo } from '@/core/storage';

// A screen's own status bar style (iOS lets each screen own it). Expo Go's iOS shell keeps the
// app-wide status bar instead (expo-status-bar works there) and errors when a screen sets one.
export const screenStatusBar = (style: 'light' | 'dark') =>
  isExpoGo ? {} : { statusBarStyle: style };
