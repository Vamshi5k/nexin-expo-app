/**
 * @jest-environment node
 */
import type { ConfigContext, ExpoConfig } from 'expo/config';
import type { ExportedConfig } from 'expo/config-plugins';

import brandConfig from '@brand/brand.config';
import { resolveEnv } from '@brand/env';
import { parseBrand } from '@brand/schema';

import { androidReleaseProblems, releaseSummary } from '../../scripts/lib/release-check';

// Jest compiles TypeScript itself; tsx's require hook is only for Expo CLI.
jest.mock('tsx/cjs', () => ({}));

const brand = parseBrand(brandConfig);
const OVERRIDES = ['API_HOST', 'SOCKET_URL', 'CLIENT_TOKEN'] as const;

// app.config.ts reads APP_ENV when it loads, so load a fresh copy per environment.
function resolveConfig(appEnv: string): ExportedConfig {
  const saved = { ...process.env };
  process.env.APP_ENV = appEnv;
  for (const key of OVERRIDES) delete process.env[key];

  try {
    let config: ExportedConfig | undefined;
    jest.isolateModules(() => {
      const appConfig = (
        jest.requireActual('../../app.config') as {
          default: (c: ConfigContext) => ExportedConfig;
        }
      ).default;
      config = appConfig({
        config: {},
        projectRoot: process.cwd(),
        staticConfigPath: null,
        packageJsonPath: null,
      });
    });
    return config as ExportedConfig;
  } finally {
    process.env = saved;
  }
}

describe('app.config.ts production Android', () => {
  const config = resolveConfig('production');
  const extra = config.extra as { appEnv: string; env: ReturnType<typeof resolveEnv> };

  it('uses the production package with no suffix', () => {
    expect(config.android?.package).toBe(brand.androidPackage);
  });

  it('takes versionCode and version from the brand', () => {
    expect(config.android?.versionCode).toBe(brand.androidVersionCode);
    expect(config.version).toBe(brand.appVersion);
  });

  it('bakes the production backend into extra', () => {
    expect(extra.appEnv).toBe('production');
    expect(extra.env.apiHost).toBe(resolveEnv('production').apiHost);
    expect(extra.env.socketUrl).toBe(resolveEnv('production').socketUrl);
    expect(extra.env.apiHost).not.toBe(resolveEnv('staging').apiHost);
  });

  it('applies the release signing mod', () => {
    expect(config.mods?.android?.appBuildGradle).toEqual(expect.any(Function));
  });

  it('passes the release check apart from machine-local files (Firebase, Maps key)', () => {
    const problems = androidReleaseProblems(config, brand).filter(
      p => !/^push is off|^GOOGLE_MAPS_ANDROID_KEY/.test(p),
    );
    expect(problems).toEqual([]);
  });
});

describe('app.config.ts production iOS', () => {
  const config = resolveConfig('production');

  it('takes its own version, build number and team from the brand', () => {
    expect(config.ios).toMatchObject({
      bundleIdentifier: brand.bundleId,
      version: brand.iosVersion ?? brand.appVersion,
      buildNumber: String(brand.iosBuildNumber),
      appleTeamId: brand.appleTeamId,
    });
  });

  it('leaves the Android version alone', () => {
    expect(config.android?.version ?? config.version).toBe(brand.appVersion);
  });
});

describe('app.config.ts development', () => {
  const config = resolveConfig('development');

  it('keeps the production iOS bundle id', () => {
    expect(config.ios?.bundleIdentifier).toBe(brand.bundleId);
  });

  it('keeps its own package and backend, which the release check rejects', () => {
    expect(config.android?.package).toBe(`${brand.androidPackage}.dev`);
    expect((config.extra as { appEnv: string }).appEnv).toBe('development');

    const problems = androidReleaseProblems(config, brand);
    expect(problems).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/APP_ENV resolved to "development"/),
        `package is ${brand.androidPackage}.dev, expected ${brand.androidPackage}`,
        expect.stringMatching(/^apiHost is a development\/staging host/),
      ]),
    );
  });
});

describe('androidReleaseProblems', () => {
  const ready: ExpoConfig = {
    name: 'Nexin EV',
    slug: 'nexin-ev',
    version: brand.appVersion,
    android: { package: brand.androidPackage, versionCode: brand.androidVersionCode },
    extra: {
      appEnv: 'production',
      env: resolveEnv('production'),
      push: { enabled: true },
      maps: { googleOnAndroid: true },
    },
  };

  it('passes a complete production config', () => {
    expect(androidReleaseProblems(ready, brand)).toEqual([]);
  });

  it('flags a wrong versionCode, missing push and missing Maps key', () => {
    const config = {
      ...ready,
      android: { ...ready.android, versionCode: 1 },
      extra: { ...ready.extra, push: { enabled: false }, maps: { googleOnAndroid: false } },
    };
    expect(androidReleaseProblems(config, brand)).toEqual([
      `versionCode is 1, expected ${brand.androidVersionCode}`,
      expect.stringMatching(/^push is off/),
      expect.stringMatching(/^GOOGLE_MAPS_ANDROID_KEY/),
    ]);
  });

  it('never puts the client token in the summary', () => {
    const summary = JSON.stringify(releaseSummary(ready));
    expect(summary).not.toContain(resolveEnv('production').clientToken);
  });
});
