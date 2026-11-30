import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { useEffect } from 'react';

import { apiError } from '@/core/api';
import { toast } from '@/shared/utils/toast';
import { sessionStore } from '@/core/session';
import { useAuth } from '@/features/auth';
import { authApi } from '@/features/auth/api/auth.api';
import { ActiveChargingScreen } from '@/features/charging';
import { chargingApi, toActiveSession } from '@/features/charging/api/charging.api';
import { readSessionLimit, saveSessionLimit } from '@/features/charging/utils/sessionLimit';
import { kv, KV_KEYS } from '@/core/storage';

import { fakeSocket, joinedRooms } from '../helpers/fakeSocket';
import { renderWithApp } from '../helpers/render';

jest.mock('@/core/log');
jest.mock('expo-keep-awake', () => ({ useKeepAwake: jest.fn() }));
jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) },
  useFocusEffect: (effect: () => void | (() => void)) =>
    jest.requireActual('react').useEffect(effect, [effect]),
}));
jest.mock('@/features/auth/api/auth.api', () => ({
  ...jest.requireActual('@/features/auth/api/auth.api'),
  authApi: { ...jest.requireActual('@/features/auth/api/auth.api').authApi, getUser: jest.fn() },
}));
jest.mock('@/features/charging/api/charging.api', () => ({
  ...jest.requireActual('@/features/charging/api/charging.api'),
  chargingApi: {
    getSession: jest.fn(),
    stopCharging: jest.fn(),
    getLiveSessions: jest.fn(async () => []),
  },
}));

const getSession = jest.mocked(chargingApi.getSession);
const stopCharging = jest.mocked(chargingApi.stopCharging);
const { useKeepAwake } = jest.requireMock<{ useKeepAwake: jest.Mock }>('expo-keep-awake');

const session = (
  over: {
    totalWh?: number;
    status?: number;
    batteryPercentage?: number | null;
    targetKwh?: number | null;
  } = {},
) =>
  toActiveSession(
    {
      transaction: {
        id: 501,
        transactionId: 9001,
        chargerId: 'Kalpa_60KW_01',
        status: over.status ?? 2,
        startDate: new Date(Date.now() - 125_000).toISOString(),
        totalWh: over.totalWh ?? 4250,
        calcPrice: 18.99,
        calcTaxPercent: 18,
        startSoc: 35,
        targetKwh: over.targetKwh === undefined ? 8.93 : over.targetKwh,
        charger: {
          powerType: 'DC',
          chargerId: 'Kalpa_60KW_01',
          station: { name: 'Demo Charging Station' },
        },
      },
      connectorDetails: [{ portType: 'CCS2' }],
      latestTransactionDetail: {
        batteryPercentage: over.batteryPercentage === undefined ? 52 : over.batteryPercentage,
        powerOffered: 24.6,
        currentImportEv: 61,
      },
    },
    'S-77',
  );

// Boot loads the user in the app; the socket connects once it is known.
const LoadUser = () => {
  const { loadUser } = useAuth();
  useEffect(() => {
    void loadUser();
  }, [loadUser]);
  return null;
};

const open = () =>
  renderWithApp(
    <>
      <LoadUser />
      <ActiveChargingScreen sessionId="S-77" />
    </>,
  );

beforeEach(async () => {
  jest.clearAllMocks();
  fakeSocket.reset();
  kv.remove(KV_KEYS.sessionLimits);
  getSession.mockResolvedValue(session());
  jest.mocked(authApi.getUser).mockResolvedValue({
    id: '1',
    userId: 'EV1',
    firstName: 'Test',
    lastName: 'User',
    email: null,
    phone: '9876543210',
    isFirstLogin: false,
    walletBalancePaise: 100000,
    isEmailVerified: false,
    isPhoneVerified: true,
    gst: null,
  });
  await sessionStore.getState().signIn('consumer', { accessToken: 'a', refreshToken: 'r' });
});

describe('Active Charging', () => {
  it('the station on top, progress toward the limit in the ring, then the stats and details', async () => {
    await open();

    expect(await screen.findByRole('header', { name: 'Demo Charging Station' })).toBeTruthy();
    expect(screen.getByText('Kalpa_60KW_01 · CCS2')).toBeTruthy();
    expect(screen.getByLabelText('Charging')).toBeTruthy();
    // No saved limit: the session's own targetKwh is the limit.
    expect(screen.getByLabelText(/^Energy delivered, 4\.250, of 8\.930 kWh, 48%/)).toBeTruthy();
    expect(screen.getByText('of 8.930 kWh')).toBeTruthy();
    expect(screen.getByLabelText('Battery level, 52%')).toBeTruthy();
    expect(screen.getByLabelText(/^Elapsed, 00:02:0\d$/)).toBeTruthy();
    // The old app's values.
    expect(screen.getByLabelText('Amount, ₹95.23')).toBeTruthy();
    expect(screen.getByText('incl. 18% GST')).toBeTruthy();
    // The main card already shows energy, so no Energy consumed tile repeats it.
    expect(screen.queryByLabelText(/^Energy consumed, /)).toBeNull();
    expect(screen.getByLabelText('Power offered, 24.60 kW')).toBeTruthy();
    expect(screen.getByLabelText('Initial charge, 35%')).toBeTruthy();
    expect(screen.getByLabelText('EV demand, 61.00 kW')).toBeTruthy();
    expect(screen.getByLabelText(/^Started time, /)).toBeTruthy();
    expect(screen.getByText('Updates live from the charger')).toBeTruthy();
    expect(useKeepAwake).toHaveBeenCalled();
  });

  it('an amount limit saved at start: ₹ so far of the limit, and the connector in the subtitle', async () => {
    saveSessionLimit('S-77', { mode: 'amount', limit: 20000, connectorId: '1' });
    await open();

    expect(await screen.findByText('of ₹200')).toBeTruthy();
    expect(screen.getAllByText('₹95.23').length).toBeGreaterThan(0);
    expect(screen.getByText('Kalpa_60KW_01 · Connector 1')).toBeTruthy();
    // Amount is the main figure, so no Amount tile; Energy consumed shows instead.
    expect(screen.queryByLabelText(/^Amount, /)).toBeNull();
    expect(screen.getByLabelText('Energy consumed, 4.250 kWh')).toBeTruthy();
    expect(screen.getByLabelText('Battery level, 52%')).toBeTruthy();
  });

  it('a battery limit shows the battery against the target and no second battery line', async () => {
    saveSessionLimit('S-77', { mode: 'battery', limit: 80, connectorId: '1' });
    await open();

    expect(await screen.findByText('52%')).toBeTruthy();
    expect(screen.getByText('of 80%')).toBeTruthy();
    // The main tile is the battery level; no second battery tile.
    expect(screen.getAllByLabelText(/^Battery level, /)).toHaveLength(1);
  });

  it('with no limit known it shows the amount so far', async () => {
    getSession.mockResolvedValue(session({ targetKwh: null }));
    await open();

    expect(await screen.findByText('Amount so far')).toBeTruthy();
    expect(screen.getAllByText('₹95.23').length).toBeGreaterThan(0);
  });

  it('a battery reading of 0 is treated as not sent; energy and cost show 0 as real values', async () => {
    getSession.mockResolvedValue(session({ totalWh: 0, batteryPercentage: 0 }));
    await open();

    expect(await screen.findByLabelText(/^Energy delivered, 0\.000, /)).toBeTruthy();
    expect(screen.getByLabelText('Amount, ₹0')).toBeTruthy();
    expect(screen.queryByLabelText(/^Battery level, /)).toBeNull();
  });

  it('joins the session room and reloads on every meterValue', async () => {
    await open();
    await screen.findByLabelText('Battery level, 52%');
    expect(joinedRooms()).toContain('S-77');

    getSession.mockResolvedValue(session({ totalWh: 5100, batteryPercentage: 55 }));
    await act(async () => fakeSocket.serverEmit('meterValue', { any: 'payload' }));

    expect(await screen.findByLabelText('Battery level, 55%')).toBeTruthy();
    expect(screen.getByLabelText(/^Energy delivered, 5\.100, /)).toBeTruthy();
  });

  it('with the socket down the chip says Reconnecting and it checks again every 15 s', async () => {
    jest.useFakeTimers();
    try {
      await open();
      await screen.findByLabelText('Battery level, 52%');
      await act(async () => fakeSocket.drop());

      expect(await screen.findByLabelText('Reconnecting')).toBeTruthy();
      expect(screen.getByText('Reconnecting to live updates')).toBeTruthy();
      const calls = getSession.mock.calls.length;
      await act(async () => {
        jest.advanceTimersByTime(15_000);
      });
      expect(getSession.mock.calls.length).toBe(calls + 1);
    } finally {
      jest.useRealTimers();
    }
  });

  it('a finished session says so, and Done forgets the saved limit', async () => {
    saveSessionLimit('S-77', { mode: 'amount', limit: 20000, connectorId: '1' });
    getSession.mockResolvedValue(session({ status: 1 }));
    await open();

    expect(await screen.findByText('Session completed')).toBeTruthy();
    expect(screen.getByLabelText('Completed')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
    expect(readSessionLimit('S-77')).toBeNull();
  });

  it('a failed load offers Retry', async () => {
    getSession.mockRejectedValueOnce(apiError('Network Error', 'network'));
    await open();

    expect(await screen.findByText("Couldn't load this session")).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(screen.getByLabelText('Battery level, 52%')).toBeTruthy());
  });
});

describe('Stop', () => {
  const openLive = async () => {
    await open();
    await screen.findByLabelText('Battery level, 52%');
  };

  it('asks first, then stops on StopTransaction and offers Done', async () => {
    stopCharging.mockResolvedValue(undefined);
    await openLive();

    await fireEvent.press(screen.getByRole('button', { name: 'Stop charging' }));
    expect(await screen.findByText('Stop charging?')).toBeTruthy();
    expect(
      screen.getByText("You'll pay for what you've used so far: ₹95.23 for 4.250 kWh."),
    ).toBeTruthy();
    expect(stopCharging).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Stop now' }));
    expect(stopCharging).toHaveBeenCalledWith('Kalpa_60KW_01', '9001');
    expect(await screen.findByRole('button', { name: 'Stopping…' })).toBeTruthy();

    getSession.mockResolvedValue(session({ status: 1 }));
    await act(async () => fakeSocket.serverEmit('StopTransaction', 'S-77'));
    expect(await screen.findByText('Session completed')).toBeTruthy();
    expect(screen.getByLabelText('Completed')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
    expect(
      jest.requireMock<{ router: { replace: jest.Mock } }>('expo-router').router.replace,
    ).toHaveBeenCalledWith('/(app)/(tabs)/home');
  });

  it('Keep charging closes the sheet without stopping', async () => {
    await openLive();
    await fireEvent.press(screen.getByRole('button', { name: 'Stop charging' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Keep charging' }));

    // The sheet mock keeps its content mounted; the confirm must be dead once cancelled.
    await fireEvent.press(screen.getByRole('button', { name: 'Stop now' }));
    expect(stopCharging).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Stop charging' })).toBeEnabled();
  });

  it('a failed stop says why and keeps the session live', async () => {
    const error = jest.spyOn(toast, 'error').mockImplementation(() => '1');
    stopCharging.mockRejectedValue(apiError('Charger is offline', 'http', 503));
    await openLive();

    await fireEvent.press(screen.getByRole('button', { name: 'Stop charging' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Stop now' }));

    await waitFor(() => expect(error).toHaveBeenCalledWith('Charger is offline'));
    expect(await screen.findByRole('button', { name: 'Stop charging' })).toBeEnabled();
  });

  it('while stopping it re-checks every 3 s; after 60 s it says so and Try again resends', async () => {
    jest.useFakeTimers();
    try {
      stopCharging.mockResolvedValue(undefined);
      await openLive();
      await fireEvent.press(screen.getByRole('button', { name: 'Stop charging' }));
      await fireEvent.press(await screen.findByRole('button', { name: 'Stop now' }));
      const calls = getSession.mock.calls.length;

      await act(async () => {
        jest.advanceTimersByTime(3_000);
      });
      expect(getSession.mock.calls.length).toBe(calls + 1);

      await act(async () => {
        jest.advanceTimersByTime(60_000);
      });
      expect(await screen.findByText('Still stopping')).toBeTruthy();
      await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
      expect(stopCharging).toHaveBeenCalledTimes(2);
    } finally {
      jest.useRealTimers();
    }
  });

  it('a poll that finds the session finished ends it even without StopTransaction', async () => {
    jest.useFakeTimers();
    try {
      stopCharging.mockResolvedValue(undefined);
      await openLive();
      await fireEvent.press(screen.getByRole('button', { name: 'Stop charging' }));
      await fireEvent.press(await screen.findByRole('button', { name: 'Stop now' }));

      getSession.mockResolvedValue(session({ status: 1 }));
      await act(async () => {
        jest.advanceTimersByTime(3_000);
      });
      expect(await screen.findByText('Session completed')).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });

  it('the charger stopping on its own ends the session and says so', async () => {
    const info = jest.spyOn(toast, 'info').mockImplementation(() => '1');
    await openLive();

    getSession.mockResolvedValue(session({ status: 1 }));
    await act(async () => fakeSocket.serverEmit('StopTransaction', { reason: 'EVDisconnected' }));

    expect(await screen.findByText('Session completed')).toBeTruthy();
    expect(info).toHaveBeenCalledWith('Charging stopped');
    expect(screen.queryByRole('button', { name: 'Stop charging' })).toBeNull();
  });
});
