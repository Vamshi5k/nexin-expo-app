import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { api } from '@/core/api';
import { sessionStore } from '@/core/session';
import { authApi } from '@/features/auth/api/auth.api';
import { ActiveChargingScreen, AutoChargeVehicleScreen } from '@/features/charging';
import {
  chargingApi,
  toActiveSession,
  toAutoChargeBody,
} from '@/features/charging/api/charging.api';
import {
  autoChargeSchema,
  canLinkAutoCharge,
  matchVehicle,
} from '@/features/charging/utils/autoCharge';
import { vehiclesApi } from '@/features/vehicles/api/vehicles.api';
import type { Vehicle } from '@/features/vehicles/types/vehicles.types';
import { toast } from '@/shared/utils/toast';

import { fakeSocket } from '../helpers/fakeSocket';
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
    ...jest.requireActual('@/features/charging/api/charging.api').chargingApi,
    getSession: jest.fn(),
    linkAutoCharge: jest.fn(),
    getLiveSessions: jest.fn(async () => []),
  },
}));
jest.mock('@/features/vehicles/api/vehicles.api', () => ({
  ...jest.requireActual('@/features/vehicles/api/vehicles.api'),
  vehiclesApi: { getVehicles: jest.fn(), getBrands: jest.fn(), getModels: jest.fn() },
}));

const getSession = jest.mocked(chargingApi.getSession);
const linkAutoCharge = jest.mocked(chargingApi.linkAutoCharge);
const getVehicles = jest.mocked(vehiclesApi.getVehicles);

const NEXON: Vehicle = {
  id: '7',
  regNo: 'KA01AB1234',
  macId: null,
  maxAmountRupees: 500,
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

const session = (over: { macId?: string | null; vehicleId?: number | null } = {}) =>
  toActiveSession(
    {
      transaction: {
        id: 501,
        transactionId: 9001,
        chargerId: 'Kalpa_60KW_01',
        status: 2,
        startDate: new Date().toISOString(),
        totalWh: 1000,
        calcPrice: 18.99,
        macId: over.macId === undefined ? 'AA:BB:CC:DD:EE:FF' : over.macId,
        vehicleId: over.vehicleId ?? null,
        charger: { powerType: 'DC', chargerId: 'Kalpa_60KW_01', station: { name: 'Demo' } },
      },
    },
    'S-77',
  );

beforeEach(async () => {
  jest.clearAllMocks();
  fakeSocket.reset();
  getSession.mockResolvedValue(session());
  getVehicles.mockResolvedValue([NEXON]);
  jest.mocked(authApi.getUser).mockRejectedValue(new Error('not needed'));
  await sessionStore.getState().signIn('consumer', { accessToken: 'a', refreshToken: 'r' });
});

describe('auto charge rules', () => {
  it('offers linking only for a MAC the charger matched to no vehicle', () => {
    expect(canLinkAutoCharge({ macId: 'AA', vehicleId: null })).toBe(true);
    expect(canLinkAutoCharge({ macId: 'AA', vehicleId: '7' })).toBe(false);
    expect(canLinkAutoCharge({ macId: null, vehicleId: null })).toBe(false);
    expect(canLinkAutoCharge(null)).toBe(false);
  });

  it('matches the vehicle of the model, the typed plate first', () => {
    const other = { ...NEXON, id: '8', regNo: 'KA05ZZ0001' };
    expect(matchVehicle([NEXON, other], '12', 'ka05zz0001')?.id).toBe('8');
    expect(matchVehicle([NEXON, other], '12', '')?.id).toBe('7');
    expect(matchVehicle([NEXON], '99', 'KA01AB1234')).toBeNull();
    expect(matchVehicle([NEXON], null, '')).toBeNull();
  });

  it('sends the old app body: model, plate, MAC as vinNumber, max amount', () => {
    expect(
      toAutoChargeBody({
        modelId: '12',
        regNo: ' ka01ab1234 ',
        macId: 'aa:bb',
        maxAmountRupees: 500,
      }),
    ).toEqual({ modelId: 12, regNo: 'KA01AB1234', vinNumber: 'AA:BB', maxAmount: 500 });
    expect(
      toAutoChargeBody({ modelId: '12', regNo: 'X', macId: 'M', maxAmountRupees: null }),
    ).not.toHaveProperty('maxAmount');
  });

  it('requires brand, model, MAC and plate; max amount is optional digits', () => {
    const errors = autoChargeSchema
      .safeParse({
        brandId: '',
        modelId: '',
        macId: ' ',
        regNo: '',
        maxAmount: '5a',
      })
      .error?.issues.map(issue => issue.message);
    expect(errors).toEqual([
      'Brand is required',
      'Model is required',
      'MAC ID is required',
      'Registration number is required',
      'Must be a valid number',
    ]);
  });

  it('links with the confirmed method on /vehicle/:id?type=Charging', async () => {
    const request = jest.spyOn(api, 'request').mockResolvedValue({ data: {} });
    const { chargingApi: real } = jest.requireActual<
      typeof import('@/features/charging/api/charging.api')
    >('@/features/charging/api/charging.api');

    await real.linkAutoCharge('7', {
      modelId: '12',
      regNo: 'X',
      macId: 'M',
      maxAmountRupees: null,
    });
    expect(request).toHaveBeenCalledWith({
      method: 'put',
      url: '/vehicle/7',
      params: { type: 'Charging' },
      data: { modelId: 12, regNo: 'X', vinNumber: 'M' },
    });
    request.mockRestore();
  });
});

describe('Add Vehicle Auto Charge sheet', () => {
  it('is hidden when the charger matched a vehicle', async () => {
    getSession.mockResolvedValue(session({ vehicleId: 7 }));
    await renderWithApp(<ActiveChargingScreen sessionId="S-77" />);

    expect(await screen.findByRole('button', { name: 'Stop charging' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Add Vehicle Auto Charge' })).toBeNull();
  });

  it('picks a vehicle and links the MAC to it', async () => {
    const success = jest.spyOn(toast, 'success').mockImplementation(() => '1');
    linkAutoCharge.mockResolvedValue(undefined);
    await renderWithApp(<ActiveChargingScreen sessionId="S-77" />);

    await fireEvent.press(await screen.findByRole('button', { name: 'Add Vehicle Auto Charge' }));
    expect(await screen.findByText('Select Vehicle')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeDisabled();

    await fireEvent.press(await screen.findByRole('radio', { name: 'Tata Nexon EV, KA01AB1234' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Confirm' }));

    expect(linkAutoCharge).toHaveBeenCalledWith('7', {
      modelId: '12',
      regNo: 'KA01AB1234',
      macId: 'AA:BB:CC:DD:EE:FF',
      maxAmountRupees: 500,
    });
    await waitFor(() => expect(success).toHaveBeenCalledWith('Auto charge enabled successfully'));
  });

  it('with no vehicles says so; Add New Vehicle opens Auto Charge Vehicle with the MAC', async () => {
    getVehicles.mockResolvedValue([]);
    await renderWithApp(<ActiveChargingScreen sessionId="S-77" />);

    await fireEvent.press(await screen.findByRole('button', { name: 'Add Vehicle Auto Charge' }));
    expect(await screen.findByText('No Vehicles Added')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Add New Vehicle' }));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/(app)/auto-charge',
      params: { macId: 'AA:BB:CC:DD:EE:FF' },
    });
  });
});

describe('Auto Charge Vehicle screen', () => {
  beforeEach(() => {
    jest.mocked(vehiclesApi.getBrands).mockResolvedValue([
      { id: '1', name: 'Tata' },
      { id: '2', name: 'MG' },
    ]);
    jest.mocked(vehiclesApi.getModels).mockResolvedValue([
      { id: '12', name: 'Nexon EV' },
      { id: '13', name: 'Tiago EV' },
    ]);
  });

  const pick = async (field: RegExp, option: string) => {
    await fireEvent.press(screen.getByRole('button', { name: field }));
    await fireEvent.press(await screen.findByRole('radio', { name: option }));
  };

  it('shows the required errors on submit', async () => {
    await renderWithApp(<AutoChargeVehicleScreen macId="AA:BB" />);

    await fireEvent.press(screen.getByRole('button', { name: 'Add Vehicle' }));
    expect(await screen.findByText('Brand is required')).toBeTruthy();
    expect(screen.getByText('Model is required')).toBeTruthy();
    expect(screen.getByText('Registration number is required')).toBeTruthy();
    expect(linkAutoCharge).not.toHaveBeenCalled();
  });

  it('an owned model fills in its plate, and saving links that vehicle', async () => {
    const success = jest.spyOn(toast, 'success').mockImplementation(() => '1');
    linkAutoCharge.mockResolvedValue(undefined);
    await renderWithApp(<AutoChargeVehicleScreen macId="AA:BB" />);

    await pick(/^Brand/, 'Tata');
    await pick(/^Model/, 'Nexon EV');
    expect(screen.getByDisplayValue('KA01AB1234')).toBeTruthy();
    expect(screen.getByDisplayValue('500')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Add Vehicle' }));
    await waitFor(() =>
      expect(linkAutoCharge).toHaveBeenCalledWith('7', {
        modelId: '12',
        regNo: 'KA01AB1234',
        macId: 'AA:BB',
        maxAmountRupees: 500,
      }),
    );
    expect(success).toHaveBeenCalledWith('Auto charge enabled successfully');
    expect(router.back).toHaveBeenCalled();
  });

  it("a model the driver doesn't own is stopped, never sent without a vehicle", async () => {
    const error = jest.spyOn(toast, 'error').mockImplementation(() => '1');
    await renderWithApp(<AutoChargeVehicleScreen macId="AA:BB" />);

    await pick(/^Brand/, 'Tata');
    await pick(/^Model/, 'Tiago EV');
    await fireEvent.changeText(screen.getByLabelText('Registration Number'), 'KA02CD5678');

    await fireEvent.press(screen.getByRole('button', { name: 'Add Vehicle' }));
    await waitFor(() =>
      expect(error).toHaveBeenCalledWith('Vehicle data incomplete. Please re-add vehicle.'),
    );
    expect(linkAutoCharge).not.toHaveBeenCalled();
  });
});
