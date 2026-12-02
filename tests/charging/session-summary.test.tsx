import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { router } from 'expo-router';

import { apiError } from '@/core/api';
import { sessionStore } from '@/core/session';
import { authApi } from '@/features/auth/api/auth.api';
import { SessionSummaryScreen } from '@/features/charging';
import { chargingApi, toActiveSession } from '@/features/charging/api/charging.api';
import { readSessionLimit, saveSessionLimit } from '@/features/charging/utils/sessionLimit';
import { historyApi } from '@/features/history/api/history.api';
import { kv, KV_KEYS } from '@/core/storage';

import { renderWithApp } from '../helpers/render';

jest.mock('@/core/log');
jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(async () => true),
  shareAsync: jest.fn(async () => undefined),
}));
jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
    dismissTo: jest.fn(),
    canGoBack: jest.fn(() => true),
  },
  useFocusEffect: (effect: () => void | (() => void)) =>
    jest.requireActual('react').useEffect(effect, [effect]),
}));
jest.mock('@/features/auth/api/auth.api', () => ({
  ...jest.requireActual('@/features/auth/api/auth.api'),
  authApi: { ...jest.requireActual('@/features/auth/api/auth.api').authApi, getUser: jest.fn() },
}));
jest.mock('@/features/charging/api/charging.api', () => ({
  ...jest.requireActual('@/features/charging/api/charging.api'),
  chargingApi: { getSession: jest.fn(), getLiveSessions: jest.fn(async () => []) },
}));
jest.mock('@/features/history/api/history.api', () => ({
  ...jest.requireActual('@/features/history/api/history.api'),
  historyApi: { downloadInvoicePdf: jest.fn() },
}));

const getSession = jest.mocked(chargingApi.getSession);
const downloadPdf = jest.mocked(historyApi.downloadInvoicePdf);

const session = (
  over: { status?: number; powerType?: string; helpNumber?: string | null; price?: string } = {},
) =>
  toActiveSession(
    {
      transaction: {
        id: 501,
        transactionId: 9001,
        chargerId: 'Kalpa_60KW_01',
        status: over.status ?? 1,
        startDate: '2026-11-30T08:00:00.000Z',
        updatedAt: '2026-11-30T08:42:10.000Z',
        totalWh: 12400,
        calcPrice: 18.99,
        calcTaxPercent: 18,
        price: over.price ?? '277.86',
        startSoc: 35,
        stopSoc: 80,
        charger: {
          powerType: over.powerType ?? 'DC',
          chargerId: 'Kalpa_60KW_01',
          station: {
            name: 'Demo Charging Station',
            helpNumber: over.helpNumber === undefined ? '+919000000000' : over.helpNumber,
          },
        },
      },
      connectorDetails: [{ portType: 'CCS2' }],
    },
    'S-77',
  );

const open = () => renderWithApp(<SessionSummaryScreen sessionId="S-77" />);

beforeEach(async () => {
  jest.clearAllMocks();
  kv.remove(KV_KEYS.sessionLimits);
  getSession.mockResolvedValue(session());
  jest.mocked(authApi.getUser).mockRejectedValue(new Error('not needed'));
  await sessionStore.getState().signIn('consumer', { accessToken: 'a', refreshToken: 'r' });
});

describe('Charging Session Summary', () => {
  it('shows what the session came to', async () => {
    await open();

    expect(await screen.findByText('Charging Complete')).toBeTruthy();
    expect(screen.getByText('Demo Charging Station · Kalpa_60KW_01 (DC)')).toBeTruthy();
    expect(screen.getByLabelText('Total Paid, ₹277.86')).toBeTruthy();
    expect(screen.getByText('42m 10s')).toBeTruthy();
    expect(screen.getByLabelText('Energy Used, 12.40 kWh')).toBeTruthy();
    expect(screen.getByText('35% → 80%')).toBeTruthy();
    expect(screen.getByText('CCS2')).toBeTruthy();
    expect(screen.getByText('+919000000000')).toBeTruthy();
  });

  it('forgets the saved limit once the session has ended', async () => {
    saveSessionLimit('S-77', { mode: 'amount', limit: 20000, connectorId: '1' });
    await open();

    await screen.findByText('Charging Complete');
    expect(readSessionLimit('S-77')).toBeNull();
  });

  it('AC hides the battery row; no help number says Not Available', async () => {
    getSession.mockResolvedValue(session({ powerType: 'AC', helpNumber: null }));
    await open();

    expect(await screen.findByText('Charging Complete')).toBeTruthy();
    expect(screen.queryByText('35% → 80%')).toBeNull();
    expect(screen.getByText('Not Available')).toBeTruthy();
  });

  it('calls support', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await open();

    await fireEvent.press(await screen.findByText('+919000000000'));
    expect(openURL).toHaveBeenCalledWith('tel:+919000000000');
  });

  it('a failed load offers Retry instead of showing ₹0.00', async () => {
    getSession.mockRejectedValueOnce(apiError('Network Error', 'network'));
    await open();

    expect(await screen.findByText("Couldn't load this session")).toBeTruthy();
    expect(screen.queryByText('₹0.00')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Charging Complete')).toBeTruthy();
  });

  it('a session still running points to the live screen', async () => {
    getSession.mockResolvedValue(session({ status: 2 }));
    await open();

    expect(await screen.findByText('Still charging')).toBeTruthy();
    expect(screen.queryByText('Download Receipt')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'View live session' }));
    expect(router.replace).toHaveBeenCalledWith({
      pathname: '/(app)/charging/[sessionId]',
      params: { sessionId: 'S-77' },
    });
  });

  it('Go Back goes home, never to the screen that started the charge', async () => {
    await open();

    await fireEvent.press(await screen.findByRole('button', { name: 'Go Back' }));
    expect(router.dismissTo).toHaveBeenCalledWith('/(app)/(tabs)/home');
    expect(router.back).not.toHaveBeenCalled();
  });

  it('downloads the receipt by the transaction database id', async () => {
    downloadPdf.mockResolvedValue('file:///cache/invoice-9001.pdf');
    await open();

    await fireEvent.press(await screen.findByRole('button', { name: 'Download Receipt' }));
    await waitFor(() => expect(downloadPdf).toHaveBeenCalledWith('501', 'invoice-9001.pdf'));
  });
});
