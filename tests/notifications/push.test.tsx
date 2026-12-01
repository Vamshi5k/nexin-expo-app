import { act, render, waitFor } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';

import { sessionStore } from '@/core/session';
import { kv, KV_KEYS } from '@/core/storage';
import { AuthProvider, useAuth } from '@/features/auth';
import { authApi } from '@/features/auth/api/auth.api';
import { FleetProvider } from '@/features/fleet';
import { PushListener } from '@/features/notifications';
import { sendPushToken, syncPushToken } from '@/features/notifications/utils/push';
import { pushChannel, pushRoute, sentKey } from '@/features/notifications/utils/pushRoute';

jest.mock('@/core/log');
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
}));
jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 3, HIGH: 4 },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  scheduleNotificationAsync: jest.fn(async () => 'id'),
  getPermissionsAsync: jest.fn(async () => ({ granted: true })),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  getLastNotificationResponseAsync: jest.fn(async () => null),
}));
jest.mock('@/features/auth/api/auth.api', () => ({
  ...jest.requireActual('@/features/auth/api/auth.api'),
  authApi: {
    ...jest.requireActual('@/features/auth/api/auth.api').authApi,
    getUser: jest.fn(),
    registerPushToken: jest.fn(),
  },
}));

const registerPushToken = jest.mocked(authApi.registerPushToken);
const onResponse = jest.mocked(Notifications.addNotificationResponseReceivedListener);
const lastResponse = jest.mocked(Notifications.getLastNotificationResponseAsync);

const response = (id: string, data: Record<string, unknown>) =>
  ({
    notification: { request: { identifier: id, content: { data } } },
  }) as unknown as Notifications.NotificationResponse;

beforeEach(() => {
  jest.clearAllMocks();
  kv.remove(KV_KEYS.pushTokenSent);
});

describe('pushRoute', () => {
  it('charging start and progress open the live session, or history without one', () => {
    expect(pushRoute({ type: 'charging-start', sessionId: 'S-1' })).toEqual({
      pathname: '/(app)/charging/[sessionId]',
      params: { sessionId: 'S-1' },
    });
    expect(pushRoute({ type: 'charging-soc', sessionId: 'S-1' })).toEqual({
      pathname: '/(app)/charging/[sessionId]',
      params: { sessionId: 'S-1' },
    });
    expect(pushRoute({ type: 'charging-start' })).toEqual({
      pathname: '/(app)/charging/history',
      params: { filter: 'active' },
    });
  });

  it('charging end opens the session summary, or history without one', () => {
    expect(pushRoute({ type: 'charging-end', sessionId: 'S-1' })).toEqual({
      pathname: '/(app)/charging/[sessionId]/summary',
      params: { sessionId: 'S-1' },
    });
    expect(pushRoute({ type: 'charging-end' })).toBe('/(app)/charging/history');
  });

  it('offers and everything else open Notifications', () => {
    expect(pushRoute({ type: 'Offers' })).toBe('/(app)/notifications');
    expect(pushRoute({ type: 'Maintenance' })).toBe('/(app)/notifications');
    expect(pushRoute(undefined)).toBe('/(app)/notifications');
  });
});

describe('pushChannel', () => {
  it("each type has the old app's channel; the rest use default", () => {
    expect(pushChannel({ type: 'charging-start' })).toBe('charging-start-channel');
    expect(pushChannel({ type: 'charging-end' })).toBe('charging-end-channel');
    expect(pushChannel({ type: 'charging-soc' })).toBe('charging-soc-channel');
    expect(pushChannel({ type: 'Offers' })).toBe('offers-channel');
    expect(pushChannel({ type: 'New Station' })).toBe('default');
  });
});

describe('sendPushToken', () => {
  it('sends a token once per account', async () => {
    registerPushToken.mockResolvedValue(undefined);

    await sendPushToken('1', 'tok-a');
    await sendPushToken('1', 'tok-a');
    expect(registerPushToken).toHaveBeenCalledTimes(1);
    expect(kv.getString(KV_KEYS.pushTokenSent)).toBe(sentKey('1', 'tok-a'));

    // A new token, or another account on this phone, is sent again.
    await sendPushToken('1', 'tok-b');
    await sendPushToken('2', 'tok-b');
    expect(registerPushToken).toHaveBeenCalledTimes(3);
  });

  it("a failed send isn't recorded, so the next try sends it", async () => {
    registerPushToken.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);

    await sendPushToken('1', 'tok-a');
    expect(kv.getString(KV_KEYS.pushTokenSent)).toBeUndefined();
    await sendPushToken('1', 'tok-a');
    expect(registerPushToken).toHaveBeenCalledTimes(2);
  });
});

describe('syncPushToken', () => {
  it('does nothing in a build without Firebase (Expo Go, .dev builds)', async () => {
    await syncPushToken('1');
    expect(registerPushToken).not.toHaveBeenCalled();
  });
});

describe('PushListener', () => {
  const LoadUser = () => {
    const { loadUser } = useAuth();
    useEffect(() => {
      void loadUser();
    }, [loadUser]);
    return null;
  };

  const open = async () => {
    jest.mocked(authApi.getUser).mockResolvedValue({
      id: '1',
      userId: 'EV1',
      firstName: 'Test',
      lastName: 'User',
      email: null,
      phone: '9876543210',
      isFirstLogin: false,
      walletBalancePaise: 0,
      isEmailVerified: false,
      isPhoneVerified: true,
      gst: null,
    });
    await sessionStore.getState().signIn('consumer', { accessToken: 'a', refreshToken: 'r' });
    await render(
      <FleetProvider>
        <AuthProvider>
          <LoadUser />
          <PushListener />
        </AuthProvider>
      </FleetProvider>,
    );
    await waitFor(() => expect(onResponse).toHaveBeenCalled());
  };

  it('a tapped push opens its screen, once', async () => {
    await open();
    const tap = onResponse.mock.calls[0][0];

    await act(async () => tap(response('n1', { type: 'charging-end', sessionId: 'S-9' })));
    await act(async () => tap(response('n1', { type: 'charging-end', sessionId: 'S-9' })));
    expect(router.push).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/(app)/charging/[sessionId]/summary',
      params: { sessionId: 'S-9' },
    });
  });

  it('the push that launched the app opens its screen', async () => {
    lastResponse.mockResolvedValueOnce(response('n2', { type: 'Offers' }));
    await open();

    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/(app)/notifications'));
  });
});
