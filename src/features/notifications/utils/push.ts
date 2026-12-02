// Not pure: talks to Firebase Messaging, expo-notifications, storage and the API (PUT /auth/fcm).
// Off in Expo Go and in builds without Firebase files for their app id (`pushEnabled`).
import { Platform } from 'react-native';

import type { Messaging, RemoteMessage } from '@react-native-firebase/messaging';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';

import { authApi } from '@/features/auth';

import { pushEnabled } from '@/core/config';
import { log } from '@/core/log';
import { isExpoGo, kv, KV_KEYS } from '@/core/storage';

import { pushChannel, sentKey } from './pushRoute';
import { PUSH_CHANNELS } from '../constants/push.constants';

type FirebaseMessaging = typeof import('@react-native-firebase/messaging');

// Loaded on demand: Expo Go and builds without Firebase have no native module to load.
export function firebase(): { lib: FirebaseMessaging; messaging: Messaging } | null {
  if (isExpoGo || !pushEnabled) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const lib = require('@react-native-firebase/messaging') as FirebaseMessaging;
    return { lib, messaging: lib.getMessaging() };
  } catch (error) {
    log.warn('push unavailable', { error: String(error) });
    return null;
  }
}

let displayConfigured = false;

// Pushes that arrive while the app is open are shown as a banner too. Set once per app run.
export function configureForegroundDisplay() {
  if (displayConfigured) return;
  displayConfigured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function ensureChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  await Promise.all(
    PUSH_CHANNELS.map(channel =>
      Notifications.setNotificationChannelAsync(channel.id, {
        name: channel.name,
        importance: channel.high ? AndroidImportance.HIGH : AndroidImportance.DEFAULT,
      }),
    ),
  );
}

// FCM only shows a push by itself when the app is in the background and the message has a
// `notification` part; everything else is shown here, on the channel for its type.
export async function presentPush(message: RemoteMessage): Promise<void> {
  const data = (message.data ?? {}) as Record<string, unknown>;
  log.info('[push] received', { type: data.type, hasNotification: !!message.notification });
  const title = message.notification?.title ?? (typeof data.title === 'string' ? data.title : '');
  const body = message.notification?.body ?? (typeof data.body === 'string' ? data.body : '');
  if (!title && !body) {
    log.warn('[push] dropped: no title or body', { keys: Object.keys(data) });
    return;
  }

  await Notifications.scheduleNotificationAsync({
    content: { title, body, data },
    trigger: Platform.OS === 'android' ? { channelId: pushChannel(data) } : null,
  });
}

// Sends this device's FCM token for the signed-in account, once per account and token. A
// failed send isn't recorded, so the next launch or return to the app tries again.
export async function sendPushToken(accountId: string, token: string): Promise<void> {
  const key = sentKey(accountId, token);
  if (kv.getString(KV_KEYS.pushTokenSent) === key) return;

  try {
    await authApi.registerPushToken(token);
    kv.setString(KV_KEYS.pushTokenSent, key);
    log.info('push token sent');
  } catch (error) {
    log.warn('push token send failed', { error: String(error) });
  }
}

// After sign-in and after notifications are allowed: channels, then the token.
export async function syncPushToken(accountId: string): Promise<void> {
  const fb = firebase();
  if (!fb) return;

  try {
    const permission = await Notifications.getPermissionsAsync();
    if (!permission.granted) return;

    await ensureChannels();
    const token = await fb.lib.getToken(fb.messaging);
    // Development builds print it, to send a test push from the Firebase console.
    log.info(`[push] FCM token: ${token}`);
    if (token) await sendPushToken(accountId, token);
  } catch (error) {
    log.warn('push token sync failed', { error: String(error) });
  }
}

// Data-only pushes while the app is in the background or closed. Registered once, at startup.
export function registerBackgroundPush() {
  const fb = firebase();
  if (!fb) return;

  fb.lib.setBackgroundMessageHandler(fb.messaging, async message => {
    log.info('[push] received in background', { type: message.data?.type });
    if (!message.notification) await presentPush(message);
  });
}
