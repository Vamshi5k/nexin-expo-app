import { Linking, Platform } from 'react-native';

import * as Application from 'expo-application';

import { ENDPOINTS } from '@/core/endpoints';
import { isExpoGo } from '@/core/storage';

import { FORCED_PRIORITY } from '../constants/appUpdate.constants';
import type { AppUpdate, UpdateInfoDto } from '../types/appUpdate.types';

const NONE: AppUpdate = { available: false, version: null, forced: false };

export const toAppUpdate = (info: UpdateInfoDto, os: typeof Platform.OS): AppUpdate => {
  if (!info.updateAvailable) return NONE;

  const android = os === 'android';
  return {
    available: true,
    version: android ? null : info.storeVersion?.trim() || null,
    forced: android && (info.serverPriority ?? 0) >= FORCED_PRIORITY,
  };
};

// Loaded on demand: Expo Go has no Google Play / StoreKit module.
const nativeModule = () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('expo-in-app-updates') as typeof import('expo-in-app-updates');

export const appUpdateApi = {
  // Google Play on Android (only for apps installed from Play), the App Store on iOS.
  check: async (): Promise<AppUpdate> => {
    if (isExpoGo) return NONE;
    return toAppUpdate(await nativeModule().checkForUpdate(), Platform.OS);
  },

  // Google Play's own update screen, or the App Store page; the store itself if that fails.
  start: async (forced: boolean): Promise<void> => {
    const started = await nativeModule()
      .startUpdate(Platform.OS === 'android' ? forced : undefined)
      .catch(() => false);
    if (started) return;

    const packageName = Application.applicationId;
    if (Platform.OS === 'android' && packageName) {
      await Linking.openURL(ENDPOINTS.STORE.PLAY(packageName));
      return;
    }
    throw new Error('Store unavailable');
  },
};
