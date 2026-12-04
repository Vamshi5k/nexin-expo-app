import { restoreSession } from '@/features/auth/utils/authFlow';

const calls: string[] = [];

jest.mock('@/core/log');
jest.mock('@/features/client-config', () => ({ usePrimeClientConfig: jest.fn() }));
jest.mock('@/features/fleet', () => ({ useFleet: jest.fn(), fleetApi: { logout: jest.fn() } }));
jest.mock('@/core/storage', () => ({
  hydrateStorage: jest.fn(async () => {
    calls.push('storage');
  }),
  migrateLegacyStorage: jest.fn(async () => {
    calls.push('migrate');
    return { status: 'migrated', moved: [] };
  }),
  clearOtherBackendData: jest.fn(async () => {
    calls.push('backend');
  }),
}));
jest.mock('@/core/session', () => ({
  sessionStore: {
    setState: () => calls.push('signed out'),
    getState: () => ({
      hydrate: async () => {
        calls.push('hydrate');
      },
    }),
  },
}));

describe('restoreSession', () => {
  beforeEach(() => (calls.length = 0));

  it('loads storage, migrates legacy storage, checks the backend, then hydrates', async () => {
    await restoreSession();
    expect(calls).toEqual(['storage', 'migrate', 'backend', 'hydrate']);
  });

  it('still hydrates if the migration throws', async () => {
    const { migrateLegacyStorage } = jest.requireMock('@/core/storage');
    migrateLegacyStorage.mockImplementationOnce(async () => {
      throw new Error('boom');
    });
    await restoreSession();
    expect(calls).toEqual(['storage', 'backend', 'hydrate']);
  });

  it('starts signed out if the backend check fails', async () => {
    const { clearOtherBackendData } = jest.requireMock('@/core/storage');
    clearOtherBackendData.mockRejectedValueOnce(new Error('keychain'));
    await restoreSession();
    expect(calls).toEqual(['storage', 'migrate', 'signed out']);
  });
});
