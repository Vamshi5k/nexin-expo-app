import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { useEffect } from 'react';

import { sessionStore } from '@/core/session';
import { useAuth } from '@/features/auth';
import { authApi } from '@/features/auth/api/auth.api';
import { ResumeChargingBar, ResumeChargingOverlay, useRunningSessions } from '@/features/charging';
import { chargingApi, toActiveSession } from '@/features/charging/api/charging.api';
import { saveSessionLimit } from '@/features/charging/utils/sessionLimit';
import { kv, KV_KEYS } from '@/core/storage';

import { fakeSocket } from '../helpers/fakeSocket';
import { renderWithApp } from '../helpers/render';

const mockPath = { current: '/home' };

jest.mock('@/core/log');
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) },
  usePathname: () => mockPath.current,
  useFocusEffect: (effect: () => void | (() => void)) =>
    jest.requireActual('react').useEffect(effect, [effect]),
}));
jest.mock('@/features/auth/api/auth.api', () => ({
  ...jest.requireActual('@/features/auth/api/auth.api'),
  authApi: { ...jest.requireActual('@/features/auth/api/auth.api').authApi, getUser: jest.fn() },
}));
jest.mock('@/features/charging/api/charging.api', () => ({
  ...jest.requireActual('@/features/charging/api/charging.api'),
  chargingApi: { getLiveSessions: jest.fn() },
}));

const getRunning = jest.mocked(chargingApi.getLiveSessions);

const LoadUser = () => {
  const { loadUser } = useAuth();
  useEffect(() => {
    void loadUser();
  }, [loadUser]);
  return null;
};

const mount = (ui: React.ReactElement) =>
  renderWithApp(
    <>
      <LoadUser />
      {ui}
    </>,
  );

beforeEach(async () => {
  jest.clearAllMocks();
  fakeSocket.reset();
  mockPath.current = '/home';
  kv.remove(KV_KEYS.sessionLimits);
  getRunning.mockResolvedValue([{ sessionId: 'S-77' }]);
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
});

describe('Charging in progress bar', () => {
  it('shows on the tabs with one session and opens it', async () => {
    await mount(<ResumeChargingBar placement="tabs" />);

    await fireEvent.press(await screen.findByRole('button', { name: 'Charging in progress' }));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/(app)/charging/[sessionId]',
      params: { sessionId: 'S-77' },
    });
  });

  it('shows the live session: elapsed time, station, amount so far and progress', async () => {
    saveSessionLimit('S-77', { mode: 'amount', limit: 20000, connectorId: '1' });
    getRunning.mockResolvedValue([
      {
        sessionId: 'S-77',
        session: toActiveSession(
          {
            transaction: {
              status: 2,
              startDate: new Date(Date.now() - 65_000).toISOString(),
              totalWh: 4250,
              calcPrice: 18.99,
              calcTaxPercent: 18,
              charger: { station: { name: 'Demo Charging Station' } },
            },
          },
          'S-77',
        ),
      },
    ]);
    await mount(<ResumeChargingBar placement="tabs" />);

    expect(await screen.findByText(/^Charging · 00:01:0\d$/)).toBeTruthy();
    expect(screen.getByText('Demo Charging Station')).toBeTruthy();
    expect(screen.getByText('₹95.23')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Charging in progress' })).toBeTruthy();
  });

  it('with several sessions shows a card for each, and each opens its own session', async () => {
    getRunning.mockResolvedValue([{ sessionId: 'S-1' }, { sessionId: 'S-2' }]);
    await mount(<ResumeChargingBar placement="tabs" />);

    expect(
      await screen.findByRole('button', { name: 'Charging in progress, 1 of 2' }),
    ).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Charging in progress, 2 of 2' }));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/(app)/charging/[sessionId]',
      params: { sessionId: 'S-2' },
    });
  });

  it('stays hidden with nothing running, and appears on StartTransaction', async () => {
    getRunning.mockResolvedValue([]);
    await mount(<ResumeChargingBar placement="tabs" />);
    await waitFor(() => expect(getRunning).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: 'Charging in progress' })).toBeNull();

    getRunning.mockResolvedValue([{ sessionId: 'S-9' }]);
    await act(async () => fakeSocket.serverEmit('StartTransaction', 'S-9'));
    expect(await screen.findByRole('button', { name: 'Charging in progress' })).toBeTruthy();
  });

  it('floats on other screens but not over Pay & start or the live screen', async () => {
    mockPath.current = '/station/9';
    const shown = await mount(<ResumeChargingOverlay />);
    expect(await screen.findByRole('button', { name: 'Charging in progress' })).toBeTruthy();
    await shown.unmount();

    mockPath.current = '/charging-summary';
    await mount(<ResumeChargingOverlay />);
    await waitFor(() => expect(getRunning).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: 'Charging in progress' })).toBeNull();
  });

  it('a session the app saw end disappears at once, even while the server still lists it', async () => {
    let end: (id: string) => void = () => undefined;
    const Ender = () => {
      end = useRunningSessions().markEnded;
      return null;
    };
    await mount(
      <>
        <Ender />
        <ResumeChargingBar placement="tabs" />
      </>,
    );
    expect(await screen.findByRole('button', { name: 'Charging in progress' })).toBeTruthy();

    const before = getRunning.mock.calls.length;
    await act(async () => end('S-77'));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Charging in progress' })).toBeNull(),
    );
    expect(getRunning.mock.calls.length).toBe(before + 1);
  });

  it('is gone after logout', async () => {
    await mount(<ResumeChargingBar placement="tabs" />);
    expect(await screen.findByRole('button', { name: 'Charging in progress' })).toBeTruthy();

    await act(async () => sessionStore.getState().signOut());
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Charging in progress' })).toBeNull(),
    );
  });
});
