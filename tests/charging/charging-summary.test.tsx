import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { apiError } from '@/core/api';
import { sessionStore } from '@/core/session';
import { authApi } from '@/features/auth/api/auth.api';
import { ChargingSummaryScreen } from '@/features/charging';
import { chargingApi } from '@/features/charging/api/charging.api';
import type { ChargerSummary } from '@/features/charging/types/charging.types';
import { vehiclesApi } from '@/features/vehicles/api/vehicles.api';
import type { Vehicle } from '@/features/vehicles/types/vehicles.types';
import { toast } from '@/shared/utils/toast';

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
  chargingApi: { getCharger: jest.fn() },
}));
jest.mock('@/features/vehicles/api/vehicles.api', () => ({
  ...jest.requireActual('@/features/vehicles/api/vehicles.api'),
  vehiclesApi: { getVehicles: jest.fn() },
}));

const getCharger = jest.mocked(chargingApi.getCharger);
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
  await sessionStore.getState().signIn('consumer', { accessToken: 'a', refreshToken: 'r' });
});

describe('Charging Summary', () => {
  it('shows the charger, connector status and the primary vehicle', async () => {
    await open();

    expect(await screen.findByText('Demo Charging Station')).toBeTruthy();
    expect(getCharger).toHaveBeenCalledWith('13', '1');
    expect(screen.getByText('Kalpa_60KW_01 · Connector 1')).toBeTruthy();
    expect(screen.getByText('₹18.99/kWh')).toBeTruthy();
    expect(screen.getByText('Plug in your vehicle, then start')).toBeTruthy();
    expect(
      await screen.findByLabelText('Vehicle, Tata Nexon EV, KA01AB1234 · 40 kWh battery'),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: /Start Charging/ })).toBeDisabled();
  });

  it('a quick amount fills the estimate and the GST breakdown', async () => {
    await open();
    await screen.findByText('Demo Charging Station');

    await fireEvent.press(screen.getByRole('button', { name: '₹500' }));
    expect(screen.getByDisplayValue('500')).toBeTruthy();
    expect(screen.getByText('22.31 kWh')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Start Charging · ₹500' })).toBeEnabled();

    await fireEvent.press(screen.getByRole('button', { name: 'Total to Pay, ₹500' }));
    expect(screen.getByText('₹423.73')).toBeTruthy();
    expect(screen.getByText('CGST (9%)')).toBeTruthy();
    expect(screen.getByText('₹38.13')).toBeTruthy();
    expect(screen.getByText('₹38.14')).toBeTruthy();
  });

  it('kWh and Battery tabs; a quick target moves the slider', async () => {
    await open();
    await screen.findByLabelText(/^Vehicle, Tata Nexon EV/);

    await fireEvent.press(screen.getByRole('tab', { name: 'kWh' }));
    await fireEvent.press(screen.getByRole('button', { name: '10 kWh' }));
    expect(screen.getByText('1 kWh ≈ ₹18.99 at this station')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Start Charging · ₹224.08' })).toBeTruthy();

    await fireEvent.press(screen.getByRole('tab', { name: 'Battery' }));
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

  it('AC chargers have no Battery tab', async () => {
    getCharger.mockResolvedValueOnce({ ...CHARGER, powerType: 'AC', isDc: false });
    await open();
    await screen.findByText('Demo Charging Station');
    expect(screen.queryByRole('tab', { name: 'Battery' })).toBeNull();
  });

  it('picking another vehicle changes the battery estimate', async () => {
    await open();
    await fireEvent.press(await screen.findByLabelText(/^Vehicle, Tata Nexon EV/));
    await fireEvent.press(screen.getByRole('radio', { name: /^Hyundai Kona/ }));
    expect(
      await screen.findByLabelText('Vehicle, Hyundai Kona, TS09XY4321 · 64 kWh battery'),
    ).toBeTruthy();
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
    await waitFor(() => expect(screen.getByLabelText('Wallet ₹120')).toBeTruthy());

    await fireEvent.changeText(screen.getByLabelText('Enter Amount'), '450.5');
    await fireEvent.press(screen.getByRole('button', { name: 'Start Charging · ₹450.50' }));
    expect(screen.getByText('Insufficient Balance')).toBeTruthy();
    expect(screen.getByText('₹330.50')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Add ₹331' }));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/(app)/wallet/add',
      params: { amount: '331', source: 'charging' },
    });
  });

  it('enough balance: start is not wired yet and says so', async () => {
    const info = jest.spyOn(toast, 'info').mockImplementation(() => '1');
    await open();
    await screen.findByText('Demo Charging Station');
    await waitFor(() => expect(screen.getByLabelText('Wallet ₹1,000')).toBeTruthy());
    await fireEvent.press(screen.getByRole('button', { name: '₹200' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Start Charging · ₹200' }));
    expect(info).toHaveBeenCalledWith(
      'Starting a session from the app is coming in the next update.',
    );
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
    expect(screen.getByRole('button', { name: 'Start Charging · ₹200' })).toBeDisabled();
  });

  it('error with Retry, and an incomplete link', async () => {
    getCharger.mockRejectedValueOnce(apiError('Charger not found', 'http', 404));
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
});
