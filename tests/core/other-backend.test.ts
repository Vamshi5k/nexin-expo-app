import { clearOtherBackendData, KV_KEYS, SECURE_KEYS, type MigrationDeps } from '@/core/storage';

function phone(appEnv?: string) {
  const secure = new Map<string, string>([[SECURE_KEYS.accessToken, 'token']]);
  if (appEnv) secure.set(SECURE_KEYS.appEnv, appEnv);
  const kv = new Map<string, string>([
    [KV_KEYS.pushTokenSent, '1:fcm'],
    [KV_KEYS.clientConfig, '{}'],
    [KV_KEYS.appearance, 'dark'],
    [KV_KEYS.firstLogin, 'done'],
  ]);
  const deps = {
    secure: {
      get: async (key: string) => secure.get(key) ?? null,
      set: async (key: string, value: string) => void secure.set(key, value),
      remove: async (key: string) => void secure.delete(key),
    },
    kv: { remove: (key: string) => kv.delete(key) },
  } as unknown as MigrationDeps;
  return { secure, kv, deps };
}

describe('clearOtherBackendData', () => {
  it('clears the login and server data, and keeps phone preferences', async () => {
    const { secure, kv, deps } = phone();
    await clearOtherBackendData('development', deps);

    expect([...secure]).toEqual([[SECURE_KEYS.appEnv, 'development']]);
    expect([...kv.keys()]).toEqual([KV_KEYS.appearance, KV_KEYS.firstLogin]);
  });

  it('clears again when production replaces a test build', async () => {
    const { secure, deps } = phone('development');
    await clearOtherBackendData('production', deps);
    expect(secure.has(SECURE_KEYS.accessToken)).toBe(false);
  });

  it.each([
    ['production', undefined],
    ['development', 'development'],
  ])('keeps everything on %s when the backend is the same', async (appEnv, saved) => {
    const { secure, kv, deps } = phone(saved);
    await clearOtherBackendData(appEnv, deps);
    expect(secure.get(SECURE_KEYS.accessToken)).toBe('token');
    expect(kv.size).toBe(4);
  });
});
