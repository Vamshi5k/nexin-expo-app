import NetInfo from '@react-native-community/netinfo';
import { act, render, screen, waitFor } from '@testing-library/react-native';
import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import { sessionStore } from '@/core/session';
import { authApi } from '@/features/auth/api/auth.api';
import { useAuth } from '@/features/auth';
import { useSocket, useSocketEvent } from '@/features/charging';

import { fakeSocket, joinedRooms } from '../helpers/fakeSocket';
import { AppProviders } from '../helpers/render';

jest.mock('@/core/log');
jest.mock('@/features/auth/api/auth.api', () => ({
  ...jest.requireActual('@/features/auth/api/auth.api'),
  authApi: { ...jest.requireActual('@/features/auth/api/auth.api').authApi, getUser: jest.fn() },
}));

const getUser = jest.mocked(authApi.getUser);
const addNetListener = jest.mocked(NetInfo.addEventListener);

const USER = {
  id: 'U1',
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
};

let api: ReturnType<typeof useSocket> | null = null;

const Listener = ({ name, onEvent }: { name: string; onEvent: (p: unknown) => void }) => {
  useSocketEvent('StartTransaction', onEvent);
  return <Text>{name}</Text>;
};

const Probe = ({ onA, onB }: { onA: (p: unknown) => void; onB: (p: unknown) => void }) => {
  api = useSocket();
  const { loadUser } = useAuth();
  const [showA, setShowA] = useState(true);
  // Boot loads the user in the app.
  useEffect(() => {
    void loadUser();
  }, [loadUser]);
  (Probe as unknown as { hideA: () => void }).hideA = () => setShowA(false);
  return (
    <>
      <Text>{api.connected ? 'online' : 'offline'}</Text>
      {showA ? <Listener name="A" onEvent={onA} /> : null}
      <Listener name="B" onEvent={onB} />
    </>
  );
};

const mount = async (onA = jest.fn(), onB = jest.fn()) => {
  await render(
    <AppProviders>
      <Probe onA={onA} onB={onB} />
    </AppProviders>,
  );
  await screen.findByText('online');
  return { onA, onB };
};

beforeEach(async () => {
  jest.clearAllMocks();
  fakeSocket.reset();
  api = null;
  getUser.mockResolvedValue(USER);
  await sessionStore.getState().signIn('consumer', { accessToken: 'a', refreshToken: 'r' });
});

describe('socket client', () => {
  it('connects once a consumer is signed in and joins the user room', async () => {
    await mount();

    expect(fakeSocket.connect).toHaveBeenCalled();
    expect(joinedRooms()).toEqual(['U1']);
  });

  it('joins a room once and joins every room again after a reconnect', async () => {
    await mount();
    await act(async () => {
      api?.join('Kalpa_60KW_01');
      api?.join('Kalpa_60KW_01');
    });
    expect(joinedRooms()).toEqual(['U1', 'Kalpa_60KW_01']);

    await act(async () => fakeSocket.drop());
    expect(await screen.findByText('offline')).toBeTruthy();
    fakeSocket.emitted = [];
    await act(async () => fakeSocket.connect());

    expect(await screen.findByText('online')).toBeTruthy();
    expect(joinedRooms()).toEqual(['U1', 'Kalpa_60KW_01']);
  });

  it('reconnects as soon as the network is back', async () => {
    await mount();
    await act(async () => fakeSocket.drop());
    fakeSocket.connect.mockClear();

    const listener = addNetListener.mock.calls.at(-1)?.[0];
    await act(async () =>
      listener?.({ isConnected: true } as Parameters<NonNullable<typeof listener>>[0]),
    );

    expect(fakeSocket.connect).toHaveBeenCalledTimes(1);
  });

  it('a listener gets the payload and removes only its own handler', async () => {
    const { onA, onB } = await mount();
    const baseline = fakeSocket.listeners('StartTransaction');

    await act(async () => fakeSocket.serverEmit('StartTransaction', 'S-42'));
    expect(onA).toHaveBeenCalledWith('S-42');
    expect(onB).toHaveBeenCalledWith('S-42');

    await act(async () => (Probe as unknown as { hideA: () => void }).hideA());
    await waitFor(() => expect(fakeSocket.listeners('StartTransaction')).toBe(baseline - 1));
    await act(async () => fakeSocket.serverEmit('StartTransaction', 'S-43'));
    expect(onA).toHaveBeenCalledTimes(1);
    expect(onB).toHaveBeenCalledWith('S-43');
  });

  it('disconnects on logout and joins nothing after it', async () => {
    await mount();

    await act(async () => sessionStore.getState().signOut());
    expect(fakeSocket.disconnect).toHaveBeenCalled();
    expect(fakeSocket.connected).toBe(false);

    fakeSocket.emitted = [];
    await act(async () => api?.join('Kalpa_60KW_01'));
    expect(joinedRooms()).toEqual([]);
  });
});
