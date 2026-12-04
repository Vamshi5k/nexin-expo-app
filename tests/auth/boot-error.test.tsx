import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { sessionStore } from '@/core/session';
import { authApi } from '@/features/auth/api/auth.api';
import { markOnboardingDone } from '@/features/auth/utils/authFlow';
import type { User } from '@/features/auth/types/auth.types';

const mockSecureMap = new Map([['app_env', 'development']]);
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (k: string) => mockSecureMap.get(k) ?? null,
  setItemAsync: async (k: string, v: string) => void mockSecureMap.set(k, v),
  deleteItemAsync: async (k: string) => void mockSecureMap.delete(k),
}));
jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: {
    configure: () => undefined,
    addEventListener: () => () => undefined,
    fetch: async () => ({ isConnected: true }),
    refresh: async () => ({ isConnected: true }),
  },
  useNetInfo: () => ({ isConnected: true }),
}));
jest.mock('@/core/log');
// The Map tab's nearby sheet can't run on Reanimated's test mock.
jest.mock('@gorhom/bottom-sheet', () => ({
  __esModule: true,
  ...jest.requireActual('@gorhom/bottom-sheet/mock'),
}));
jest.mock('@/shared/theme/fonts', () => ({ useBrandFonts: () => ({ loaded: true, error: null }) }));
jest.mock('@/features/client-config/api/clientConfig.api', () => {
  const actual = jest.requireActual('@/features/client-config/api/clientConfig.api');
  return {
    ...actual,
    clientConfigApi: {
      ...actual.clientConfigApi,
      getConfig: jest.fn(async () => {
        throw new Error('offline');
      }),
    },
  };
});
jest.mock('@/features/stations/api/stations.api', () => ({
  ...jest.requireActual('@/features/stations/api/stations.api'),
  stationsApi: {
    getLocations: jest.fn(async () => []),
    getNearby: jest.fn(async () => []),
    getFavouriteIds: jest.fn(async () => []),
  },
}));
jest.mock('@/features/auth/api/auth.api', () => {
  const actual = jest.requireActual('@/features/auth/api/auth.api');
  return {
    ...actual,
    authApi: {
      ...actual.authApi,
      getUser: jest.fn(),
      logout: jest.fn(async () => undefined),
    },
  };
});

const { getUser } = authApi;

const USER: User = {
  id: '7',
  userId: null,
  firstName: 'Asha',
  lastName: '',
  email: null,
  phone: '9876543210',
  isFirstLogin: false,
  walletBalancePaise: 0,
  isEmailVerified: false,
  isPhoneVerified: true,
  gst: null,
};

async function settle(rounds = 20) {
  for (let i = 0; i < rounds; i++) {
    await act(async () => {
      jest.advanceTimersByTime(100);
      await Promise.resolve();
    });
  }
}

beforeEach(async () => {
  markOnboardingDone();
  jest.mocked(getUser).mockReset();
  await sessionStore.getState().signOut();
});

it('a restored session whose startup check fails shows Try Again, then Home', async () => {
  jest.mocked(getUser).mockRejectedValueOnce(new Error('network down'));
  await sessionStore.getState().signIn('consumer', { accessToken: 'a', refreshToken: 'r' });

  await renderRouter('./src/app', { initialUrl: '/' });
  await settle();
  expect(screen.getByText("Can't connect right now")).toBeTruthy();

  jest.mocked(getUser).mockResolvedValue(USER);
  await fireEvent.press(screen.getByText('Try Again'));
  await settle();
  expect(screen).toHavePathname('/home');
  expect(screen.getByTestId('station-map')).toBeTruthy();
}, 30000);

it('a user load that fails right after sign-in shows Try Again, then Home', async () => {
  await renderRouter('./src/app', { initialUrl: '/' });
  await settle();
  expect(screen).toHavePathname('/login');

  jest.mocked(getUser).mockRejectedValueOnce(new Error('network down'));
  await act(() =>
    sessionStore.getState().signIn('consumer', { accessToken: 'a', refreshToken: 'r' }),
  );
  await settle();
  expect(screen.getByText("Can't connect right now")).toBeTruthy();

  jest.mocked(getUser).mockResolvedValue(USER);
  await fireEvent.press(screen.getByText('Try Again'));
  await settle();
  expect(screen).toHavePathname('/home');
  expect(screen.getByTestId('station-map')).toBeTruthy();
}, 30000);
