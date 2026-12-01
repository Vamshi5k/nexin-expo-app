import { useEffect, useRef } from 'react';

import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';

import { useAuth } from '@/features/auth';

import { log } from '@/core/log';

import { firebase, presentPush, sendPushToken, syncPushToken } from '../utils/push';
import { pushRoute } from '../utils/pushRoute';

type PushData = Record<string, unknown> | undefined;

// Push for the signed-in driver: the FCM token (sent after sign-in and whenever it changes),
// pushes that arrive with the app open, and taps, including the one that launched the app.
export const usePushNotifications = () => {
  const { mode, user } = useAuth();
  const accountId = mode === 'consumer' ? (user?.id ?? null) : null;
  // One tap opens one screen, even when both libraries report it.
  const opened = useRef(new Set<string>());

  useEffect(() => {
    if (!accountId) return;

    void syncPushToken(accountId);
    const fb = firebase();
    if (!fb) return;
    return fb.lib.onTokenRefresh(fb.messaging, token => void sendPushToken(accountId, token));
  }, [accountId]);

  useEffect(() => {
    const fb = firebase();
    if (!fb) return;
    return fb.lib.onMessage(fb.messaging, message => void presentPush(message));
  }, []);

  useEffect(() => {
    if (!accountId) return;

    const open = (id: string | undefined, data: PushData) => {
      if (id && opened.current.has(id)) return;
      if (id) opened.current.add(id);
      log.info('push opened', { type: data?.type });
      router.push(pushRoute(data));
    };

    // Shown by the app (foreground, or data-only in the background).
    const shown = Notifications.addNotificationResponseReceivedListener(response =>
      open(response.notification.request.identifier, response.notification.request.content.data),
    );
    void Notifications.getLastNotificationResponseAsync().then(response => {
      if (response) {
        open(response.notification.request.identifier, response.notification.request.content.data);
      }
    });

    // Shown by FCM itself while the app was in the background or closed.
    const fb = firebase();
    const fromBackground = fb?.lib.onNotificationOpenedApp(fb.messaging, message =>
      open(message.messageId, message.data),
    );
    void fb?.lib.getInitialNotification(fb.messaging).then(message => {
      if (message) open(message.messageId, message.data);
    });

    return () => {
      shown.remove();
      fromBackground?.();
    };
  }, [accountId]);
};
