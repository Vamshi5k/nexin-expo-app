import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { apiError } from '@/core/api';
import { sessionStore } from '@/core/session';
import { authApi } from '@/features/auth/api/auth.api';
import { ChargingSummaryScreen } from '@/features/charging';
import { chargerNotFound, chargingApi } from '@/features/charging/api/charging.api';
import type { ChargerSummary } from '@/features/charging/types/charging.types';
import { readSessionLimit } from '@/features/charging/utils/sessionLimit';
import { vehiclesApi } from '@/features/vehicles/api/vehicles.api';
import type { Vehicle } from '@/features/vehicles/types/vehicles.types';
import { toast } from '@/shared/utils/toast';

import { fakeSocket, joinedRooms } from '../helpers/fakeSocket';
import { renderWithApp } from '../helpers/render';

jest.mock('@/core/log');
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) },
  useFocusEffect: (effect: () => void | (() => void)) =>
    jest.requireActual('react').useEffect(effect, [effect]),
}));
jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('@/features/auth/api/auth.api', () => ({
  ...jest.requireActual('@/features/auth/api/auth.api'),
  authApi: { ...jest.requireActual('@/features/auth/api/auth.api').authApi, getUser: jest.fn() },
}));
jest.mock('@/features/charging/api/charging.api', () => ({
  ...jest.requireActual('@/features/charging/api/charging.api'),
  chargingApi: { getCharger: jest.fn(), startCharging: jest.fn() },
}));
jest.mock('@/features/vehicles/api/vehicles.api', () => ({
  ...jest.requireActual('@/features/vehicles/api/vehicles.api'),
  vehiclesApi: { getVehicles: jest.fn() },
}));

const getCharger = jest.mocked(chargingApi.getCharger);
const startCharging = jest.mocked(chargingApi.startCharging);
const getVehicles = jest.mocked(vehiclesApi.getVehicles);
const getUser = jest.mocked(authApi.getUser);

const CHARGER: ChargerSummary = {
  chargerId: 'Kalpa_60KW_01',
  connectorId: '1',
  stationName: 'Demo Charging Station',
  powerType: 'DC',
  isDc: true,
  capacityKw: 60,
  portType: 'CCS2',
  connectorState: 'available',
  connectorLabel: 'Available',
  ratePaise: 1899,
  gstPercent: 18,
};

const NEXON: Vehicle = {
  id: '1',
  regNo: 'KA01AB1234',
  macId: null,
  maxAmountRupees: null,
  autoCharge: false,
  isPrimary: true,
  capacityId: '3',
  capacityKwh: 40,
  rangeKm: 312,
  modelId: '12',
  modelName: 'Nexon EV',
  brandId: '1',
  brandName: 'Tata',
};
const KONA: Vehicle = {
  ...NEXON,
  id: '2',
  regNo: 'TS09XY4321',
  isPrimary: false,
  capacityKwh: 64,
  brandName: 'Hyundai',
  modelName: 'Kona',
};

const user = (walletBalancePaise: number) => ({
  id: '1',
  userId: 'U1',
  firstName: 'Test',
  lastName: 'User',
  email: 'test@example.com',
  phone: '9876543210',
  isFirstLogin: false,
  walletBalancePaise,
  isEmailVerified: true,
  isPhoneVerified: true,
  gst: null,
});

const open = () => renderWithApp(<ChargingSummaryScreen chargerId="13" connectorId="1" />);

beforeEach(async () => {
  jest.clearAllMocks();
  getCharger.mockResolvedValue(CHARGER);
  getVehicles.mockResolvedValue([KONA, NEXON]);
  getUser.mockResolvedValue(user(100000));
  fakeSocket.reset();
  await sessionStore.getState().signIn('consumer', { accessToken: 'a', refreshToken: 'r' });
});

describe('Charging Summary', () => {
  it('shows the charger, connector status and the primary vehicle', async () => {
    await open();

    expect(await screen.findByText('Demo Charging Station')).toBeTruthy();
    expect(getCharger).toHaveBeenCalledWith('13', '1');
    expect(screen.getByText('Kalpa_60KW_01 · Connector 1')).toBeTruthy();
    expect(screen.getByLabelText('Rate, ₹18.99')).toBeTruthy();
    expect(screen.getByLabelText('Available')).toBeTruthy();
    expect(screen.getByText('Plug in your vehicle, then tap start')).toBeTruthy();
    expect(
      await screen.findByLabelText('Vehicle, Tata Nexon EV, KA01AB1234 · 40 kWh'),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pay & start' })).toBeDisabled();
  });

  it('a quick amount fills the estimate and the GST breakdown', async () => {
    await open();
    await screen.findByText('Demo Charging Station');

    await fireEvent.press(screen.getByRole('button', { name: '₹500' }));
    expect(screen.getByDisplayValue('500')).toBeTruthy();
    expect(screen.getByText('≈ 22.31 kWh incl. 18% GST')).toBeTruthy();
    expect(screen.getByLabelText('Battery, +56%')).toBeTruthy();
    expect(screen.getByLabelText('minutes, ~22')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pay ₹500 & start' })).toBeEnabled();

    await fireEvent.press(screen.getByRole('button', { name: 'Total to pay, ₹500' }));
    expect(screen.getByText('₹423.73')).toBeTruthy();
    expect(screen.getByText('CGST (9%)')).toBeTruthy();
    expect(screen.getByText('₹38.13')).toBeTruthy();
    expect(screen.getByText('₹38.14')).toBeTruthy();
  });

  it('kWh and Battery tabs; a quick target moves the slider', async () => {
    await open();
    await screen.findByLabelText(/^Vehicle, Tata Nexon EV/);

    await fireEvent.press(screen.getByRole('tab', { name: 'Energy' }));
    await fireEvent.press(screen.getByRole('button', { name: '10 kWh' }));
    expect(screen.getByText('≈ ₹224.08 incl. 18% GST')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pay ₹224.08 & start' })).toBeTruthy();

    await fireEvent.press(screen.getByRole('tab', { name: 'Battery %' }));
    expect(screen.getAllByText('+55%').length).toBeGreaterThan(0);
    await fireEvent.press(screen.getByRole('button', { name: 'Target 100%' }));
    expect(screen.getAllByText('+75%').length).toBeGreaterThan(0);

    await act(async () =>
      fireEvent(screen.getByLabelText('Battery range'), 'layout', {
        nativeEvent: { layout: { width: 300, height: 42 } },
      }),
    );
    await act(async () =>
      fireEvent(screen.getByRole('adjustable', { name: 'Current' }), 'accessibilityAction', {
        nativeEvent: { actionName: 'increment' },
      }),
    );
    expect(screen.getAllByText('+70%').length).toBeGreaterThan(0);
  });

  it('+ starts at the minimum, − never goes under it; energy steps by 1 kWh', async () => {
    await open();
    await screen.findByText('Demo Charging Station');

    await fireEvent.press(screen.getByRole('button', { name: 'Increase' }));
    expect(screen.getByDisplayValue('100')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Increase' }));
    expect(screen.getByDisplayValue('150')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Decrease' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Decrease' }));
    expect(screen.getByDisplayValue('100')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pay ₹100 & start' })).toBeEnabled();

    await fireEvent.press(screen.getByRole('tab', { name: 'Energy' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Increase' }));
    expect(screen.getByDisplayValue('1')).toBeTruthy();
  });

  it('under the minimum amount: a red hint and Pay is off', async () => {
    await open();
    await screen.findByText('Demo Charging Station');

    await fireEvent.changeText(screen.getByLabelText('Enter Amount'), '50');
    expect(screen.getByText('Minimum amount is ₹100')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pay ₹50 & start' })).toBeDisabled();

    await fireEvent.press(screen.getByRole('tab', { name: 'Energy' }));
    await fireEvent.press(screen.getByRole('button', { name: '5 kWh' }));
    expect(screen.queryByText('Minimum amount is ₹100')).toBeNull();
    expect(screen.getByRole('button', { name: 'Pay ₹112.04 & start' })).toBeEnabled();
  });

  it('Add money in the footer opens Add Money', async () => {
    await open();
    await screen.findByText('Demo Charging Station');
    await fireEvent.press(screen.getByRole('link', { name: 'Add money' }));
    expect(router.push).toHaveBeenCalledWith('/(app)/wallet/add');
  });

  it('AC chargers have no Battery tab', async () => {
    getCharger.mockResolvedValueOnce({ ...CHARGER, powerType: 'AC', isDc: false });
    await open();
    await screen.findByText('Demo Charging Station');
    expect(screen.queryByRole('tab', { name: 'Battery %' })).toBeNull();
  });

  it('picking another vehicle changes the battery estimate', async () => {
    await open();
    await fireEvent.press(await screen.findByLabelText(/^Vehicle, Tata Nexon EV/));
    await fireEvent.press(screen.getByRole('radio', { name: /^Hyundai Kona/ }));
    expect(await screen.findByLabelText('Vehicle, Hyundai Kona, TS09XY4321 · 64 kWh')).toBeTruthy();
  });

  it('without a vehicle it offers to add one', async () => {
    getVehicles.mockResolvedValueOnce([]);
    await open();
    await fireEvent.press(await screen.findByLabelText(/^Vehicle, Add a vehicle/));
    expect(router.push).toHaveBeenCalledWith('/(app)/vehicles/add');
  });

  it('too little balance: the sheet offers a rounded top-up to Add Money', async () => {
    getUser.mockResolvedValue(user(12000));
    await open();
    await screen.findByText('Demo Charging Station');
    await waitFor(() => expect(screen.getByLabelText('Wallet balance ₹120')).toBeTruthy());

    await fireEvent.changeText(screen.getByLabelText('Enter Amount'), '450.5');
    await fireEvent.press(screen.getByRole('button', { name: 'Pay ₹450.50 & start' }));
    expect(screen.getByText('Insufficient Balance')).toBeTruthy();
    expect(screen.getByText('₹330.50')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Add ₹331' }));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/(app)/wallet/add',
      params: { amount: '331', source: 'charging' },
    });
  });

  const payFor200 = async () => {
    await open();
    await screen.findByText('Demo Charging Station');
    await waitFor(() => expect(screen.getByLabelText('Wallet balance ₹1,000')).toBeTruthy());
    await fireEvent.press(screen.getByRole('button', { name: '₹200' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Pay ₹200 & start' }));
  };

  it('start: sends the limit, waits for the charger, and StartTransaction confirms it', async () => {
    startCharging.mockResolvedValue('S-77');
    await payFor200();

    expect(startCharging).toHaveBeenCalledWith('Kalpa_60KW_01', {
      connectorId: 1,
      amount: 200,
      energy: expect.closeTo(8.93, 2),
    });
    // The chosen limit is kept for Active Charging's ring.
    await waitFor(() =>
      expect(readSessionLimit('S-77')).toEqual({ mode: 'amount', limit: 20000, connectorId: '1' }),
    );
    expect(await screen.findByText('Waiting for the charger')).toBeTruthy();
    expect(screen.getByText('Request sent')).toBeTruthy();
    expect(joinedRooms()).toEqual(expect.arrayContaining(['Kalpa_60KW_01', 'S-77']));

    await act(async () => fakeSocket.serverEmit('StartTransaction', 'S-77'));
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith({
        pathname: '/(app)/charging/[sessionId]',
        params: { sessionId: 'S-77' },
      }),
    );
    expect(startCharging).toHaveBeenCalledTimes(1);
  });

  it('StartTransaction before the start response: opens the session once the id arrives', async () => {
    let respond: (id: string) => void = () => undefined;
    startCharging.mockImplementation(() => new Promise<string>(r => (respond = r)));
    await payFor200();
    expect(await screen.findByText('Starting charger')).toBeTruthy();

    await act(async () => fakeSocket.serverEmit('StartTransaction', 'S-80'));
    expect(router.replace).not.toHaveBeenCalled();

    await act(async () => respond('S-80'));
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith({
        pathname: '/(app)/charging/[sessionId]',
        params: { sessionId: 'S-80' },
      }),
    );
  });

  it('a rejected start shows the server message and Try again sends it again', async () => {
    startCharging.mockRejectedValueOnce(apiError('Connector is not ready', 'http', 400));
    startCharging.mockResolvedValueOnce('S-78');
    await payFor200();

    expect(await screen.findByText("Couldn't start charging")).toBeTruthy();
    expect(screen.getByText('Connector is not ready')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Waiting for the charger')).toBeTruthy();
    expect(startCharging).toHaveBeenCalledTimes(2);
  });

  it('no StartTransaction in 90 s: says so, and Keep waiting never sends a second start', async () => {
    jest.useFakeTimers();
    try {
      startCharging.mockResolvedValue('S-79');
      await payFor200();
      expect(await screen.findByText('Waiting for the charger')).toBeTruthy();

      await act(async () => {
        jest.advanceTimersByTime(91_000);
      });
      expect(await screen.findByText("The charger hasn't responded")).toBeTruthy();

      await fireEvent.press(screen.getByRole('button', { name: 'Keep waiting' }));
      expect(await screen.findByText('Waiting for the charger')).toBeTruthy();
      expect(startCharging).toHaveBeenCalledTimes(1);

      await act(async () => fakeSocket.serverEmit('StartTransaction', 'S-79'));
      expect(router.replace).toHaveBeenCalledWith({
        pathname: '/(app)/charging/[sessionId]',
        params: { sessionId: 'S-79' },
      });
    } finally {
      jest.useRealTimers();
    }
  });

  it('a status event on the charger room reloads the connector', async () => {
    await open();
    await screen.findByText('Demo Charging Station');
    const calls = getCharger.mock.calls.length;

    getCharger.mockResolvedValue({
      ...CHARGER,
      connectorState: 'charging',
      connectorLabel: 'Charging',
    });
    await act(async () => fakeSocket.serverEmit('status', { connectorId: 1 }));

    expect(getCharger.mock.calls.length).toBe(calls + 1);
    expect(await screen.findByText('This connector is busy right now')).toBeTruthy();
  });

  it('a busy connector cannot start', async () => {
    getCharger.mockResolvedValueOnce({
      ...CHARGER,
      connectorState: 'charging',
      connectorLabel: 'Charging',
    });
    await open();
    expect(await screen.findByText('This connector is busy right now')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: '₹200' }));
    expect(screen.getByRole('button', { name: 'Pay ₹200 & start' })).toBeDisabled();
  });

  it('pull to refresh reloads the connector, balance and vehicles', async () => {
    await open();
    await screen.findByText('Demo Charging Station');
    const before = {
      charger: getCharger.mock.calls.length,
      user: getUser.mock.calls.length,
      vehicles: getVehicles.mock.calls.length,
    };

    getCharger.mockResolvedValue({
      ...CHARGER,
      connectorState: 'charging',
      connectorLabel: 'Charging',
    });
    await act(async () =>
      screen.getByTestId('screen-scroll').props.refreshControl.props.onRefresh(),
    );

    expect(getCharger.mock.calls.length).toBe(before.charger + 1);
    expect(getUser.mock.calls.length).toBe(before.user + 1);
    expect(getVehicles.mock.calls.length).toBe(before.vehicles + 1);
    expect(await screen.findByText('This connector is busy right now')).toBeTruthy();
  });

  it('a faulted connector says it is out of service, not busy', async () => {
    getCharger.mockResolvedValueOnce({
      ...CHARGER,
      connectorState: 'faulted',
      connectorLabel: 'Faulted - Door Open',
    });
    await open();
    expect(await screen.findByText('This connector is out of service right now')).toBeTruthy();
    expect(screen.getByLabelText('Faulted - Door Open')).toBeTruthy();
    expect(screen.queryByText('This connector is busy right now')).toBeNull();
  });

  it('error with Retry, and an incomplete link', async () => {
    getCharger.mockRejectedValueOnce(apiError('Server error', 'http', 500));
    const failed = await open();
    expect(await screen.findByText("Couldn't load charger")).toBeTruthy();
    await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Retry' })));
    expect(await screen.findByText('Demo Charging Station')).toBeTruthy();
    await failed.unmount();

    await renderWithApp(<ChargingSummaryScreen />);
    expect(
      screen.getByText('This charger link is incomplete. Pick a connector from the station.'),
    ).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Find a station' }));
    expect(router.replace).toHaveBeenCalledWith('/(app)/(tabs)/home');
    expect(getCharger).toHaveBeenCalledTimes(2);
  });

  it('an unknown charger from a scan says so and offers the scanner, never a blank screen', async () => {
    getCharger.mockRejectedValue(apiError('Not found', 'http', 404));
    await renderWithApp(<ChargingSummaryScreen chargerId="999" connectorId="1" fromScan />);

    expect(await screen.findByText('Charger not found')).toBeTruthy();
    expect(
      screen.getByText(
        "We couldn't find this charger or connector. Check the QR code and scan again.",
      ),
    ).toBeTruthy();
    expect(screen.queryByText(/undefined/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Scan again' }));
    expect(router.replace).toHaveBeenCalledWith('/(app)/scan');
  });

  it('a missing connector from a station points back to the station list', async () => {
    getCharger.mockRejectedValue(chargerNotFound());
    await open();

    expect(await screen.findByText('Charger not found')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Find a station' }));
    expect(router.replace).toHaveBeenCalledWith('/(app)/(tabs)/home');
  });

  it('a failed load after a scan offers Retry and the scanner', async () => {
    getCharger.mockRejectedValue(apiError('Network Error', 'network'));
    await renderWithApp(<ChargingSummaryScreen chargerId="13" connectorId="1" fromScan />);

    expect(await screen.findByText("Couldn't load charger")).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Scan again' }));
    expect(router.replace).toHaveBeenCalledWith('/(app)/scan');
  });
});
