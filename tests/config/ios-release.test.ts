/**
 * @jest-environment node
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { ExpoConfig } from 'expo/config';
import { IOSConfig, type ExportedConfig } from 'expo/config-plugins';

import brandConfig from '@brand/brand.config';
import { resolveEnv } from '@brand/env';
import { parseBrand } from '@brand/schema';

import withFirebaseIosOnly from '../../plugins/withFirebaseIosOnly';
import { addReleaseCheck, applyReleaseEnv, CHECK_PHASE } from '../../plugins/withIosReleaseEnv';
import { iosReleaseProblems, iosReleaseSummary } from '../../scripts/lib/ios-release-check';
import { signingReport } from '../../scripts/lib/ios-signing';
import { internalExportOptions, testArchiveProblem } from '../../scripts/lib/testflight';

const brand = parseBrand({
  ...brandConfig,
  iosVersion: '2.0.0',
  appleTeamId: 'ABCDE12345',
  iosAppStoreId: '123456789',
});

// The ios/ files `expo prebuild` starts from, so an SDK upgrade that changes them fails here.
const root = mkdtempSync(join(tmpdir(), 'ios-template-'));
execFileSync('tar', [
  '-xzf',
  join(__dirname, '../../node_modules/expo/template.tgz'),
  '-C',
  root,
  '--strip-components=1',
]);

describe('applyReleaseEnv', () => {
  const template = execFileSync('cat', [join(root, 'ios/.xcode.env')], { encoding: 'utf8' });
  const patched = applyReleaseEnv(template, 'production');

  const appEnvIn = (configuration: string) =>
    execFileSync('bash', ['-c', `${patched}\necho "$APP_ENV"`], {
      encoding: 'utf8',
      env: { ...process.env, CONFIGURATION: configuration, APP_ENV: 'development' },
    }).trim();

  it('fixes APP_ENV for release builds and leaves debug builds alone', () => {
    expect(appEnvIn('Release')).toBe('production');
    expect(appEnvIn('Debug')).toBe('development');
  });

  it('is idempotent', () => {
    expect(applyReleaseEnv(patched, 'production')).toBe(patched);
  });
});

describe('addReleaseCheck', () => {
  it('runs first in the app target, once', () => {
    const project = IOSConfig.XcodeUtils.getPbxproj(root);
    const props = { appEnv: 'development', bundleId: brand.bundleId };
    addReleaseCheck(project, props);
    addReleaseCheck(project, props);

    const { uuid } = project.getFirstTarget();
    const phases: { comment: string }[] = project.pbxNativeTargetSection()[uuid].buildPhases;
    expect(phases.map(p => p.comment).indexOf(CHECK_PHASE)).toBe(0);
    expect(phases.filter(p => p.comment === CHECK_PHASE)).toHaveLength(1);
    expect(project.writeSync()).toContain('--env=development');
  });
});

describe('iosReleaseProblems', () => {
  const ready: ExpoConfig = {
    name: brand.appName,
    slug: brand.slug,
    ios: {
      bundleIdentifier: brand.bundleId,
      appleTeamId: brand.appleTeamId,
      entitlements: { 'aps-environment': 'development' },
      infoPlist: {
        CFBundleShortVersionString: '2.0.0',
        CFBundleVersion: String(brand.iosBuildNumber),
        AppStoreID: brand.iosAppStoreId,
        UIBackgroundModes: ['remote-notification'],
      },
    },
    extra: {
      appEnv: 'production',
      env: resolveEnv('production'),
      push: { enabled: false, ios: true },
      maps: { googleOnIos: true },
    },
  };

  it('passes a complete production config', () => {
    expect(iosReleaseProblems(ready, brand, brand.bundleId)).toEqual([]);
  });

  it('rejects another backend, Firebase app and missing push setup', () => {
    const config = {
      ...ready,
      ios: { ...ready.ios, entitlements: {} },
      extra: { ...ready.extra, appEnv: 'staging', env: resolveEnv('staging') },
    };
    expect(iosReleaseProblems(config, brand, 'com.other.app')).toEqual([
      'appEnv is staging, expected production',
      expect.stringMatching(/^apiHost is/),
      expect.stringMatching(/^socketUrl is/),
      expect.stringMatching(/^GoogleService-Info\.plist is for com\.other\.app/),
      expect.stringMatching(/aps-environment/),
    ]);
  });

  it('accepts a test build only with a test backend and its own name', () => {
    const extra = { ...ready.extra, appEnv: 'development', env: resolveEnv('development') };
    const test = { ...ready, name: `${brand.appName} (Dev)`, extra };
    expect(iosReleaseProblems(test, brand, brand.bundleId, 'development')).toEqual([]);
    expect(iosReleaseProblems(test, brand, brand.bundleId)).toContain(
      'appEnv is development, expected production',
    );
    expect(
      iosReleaseProblems({ ...test, name: brand.appName }, brand, brand.bundleId, 'development'),
    ).toEqual([expect.stringMatching(/must not be named/)]);
  });

  it('never puts the client token in the summary', () => {
    expect(JSON.stringify(iosReleaseSummary(ready))).not.toContain(
      resolveEnv('production').clientToken,
    );
  });
});

describe('signingReport', () => {
  const profile = { name: 'Store', push: 'production', expires: '2099-01-01' };

  it('warns without a distribution certificate and ignores other teams', () => {
    const mine = { name: 'Apple Development: A', team: 'TEAM' };
    const other = { name: 'Apple Distribution: B', team: 'OTHER' };
    expect(signingReport('TEAM', [mine, other], [profile])).toEqual({
      problems: [],
      warnings: [expect.stringMatching(/^no Apple Distribution/)],
    });
    expect(signingReport('TEAM', [other], [profile]).problems).toHaveLength(1);
  });

  it('rejects a store profile without production push', () => {
    const mine = { name: 'Apple Distribution: A', team: 'TEAM' };
    expect(signingReport('TEAM', [mine], [{ ...profile, push: undefined }])).toEqual({
      problems: ['the App Store provisioning profile does not allow production push'],
      warnings: [],
    });
  });
});

describe('TestFlight test builds', () => {
  it('are exported for internal testers only', () => {
    expect(internalExportOptions('ABCDE12345')).toMatch(
      /<key>testFlightInternalTestingOnly<\/key>\s*<true\/>/,
    );
  });

  it('never upload a production archive', () => {
    expect(testArchiveProblem({ extra: { appEnv: 'development' } })).toBeNull();
    expect(testArchiveProblem({ extra: { appEnv: 'production' } })).toMatch(/production/);
    expect(testArchiveProblem({})).not.toBeNull();
  });
});

describe('withFirebaseIosOnly', () => {
  it('sets up iOS and leaves Android alone', () => {
    const config = { name: 'App', slug: 'app', _internal: { projectRoot: root } };
    const { mods }: ExportedConfig = withFirebaseIosOnly(config);
    expect(mods?.ios).toHaveProperty('xcodeproj');
    expect(mods?.android).toEqual({});
  });
});
