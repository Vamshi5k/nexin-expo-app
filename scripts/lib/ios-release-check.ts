import type { ExpoConfig } from 'expo/config';

import { resolveEnv, type AppEnv } from '../../brand/env';
import type { BrandConfig } from '../../brand/schema';

type Extra = {
  appEnv?: unknown;
  env?: { apiHost?: unknown; socketUrl?: unknown; clientToken?: unknown };
  push?: { ios?: unknown };
  maps?: { googleOnIos?: unknown };
};

// Only non-secret fields: no client token, no API keys.
export function iosReleaseSummary(config: ExpoConfig) {
  const extra = (config.extra ?? {}) as Extra;
  const infoPlist = config.ios?.infoPlist ?? {};
  return {
    appEnv: extra.appEnv,
    appName: config.name,
    bundleId: config.ios?.bundleIdentifier,
    version: infoPlist.CFBundleShortVersionString as unknown,
    buildNumber: infoPlist.CFBundleVersion as unknown,
    appleTeamId: config.ios?.appleTeamId,
    appStoreId: infoPlist.AppStoreID as unknown,
    apiHost: extra.env?.apiHost,
    socketUrl: extra.env?.socketUrl,
    push: extra.push?.ios === true,
    googleMapsIos: extra.maps?.googleOnIos === true,
  };
}

// Why a config resolved with `expo config --type introspect` must not be uploaded as a build for
// appEnv. Only a production build may carry the live app's name.
export function iosReleaseProblems(
  config: ExpoConfig,
  brand: BrandConfig,
  firebaseBundleId: string | null,
  appEnv: AppEnv = 'production',
): string[] {
  const summary = iosReleaseSummary(config);
  const backend = resolveEnv(appEnv);
  const extra = (config.extra ?? {}) as Extra;
  const problems: string[] = [];

  const expected = {
    appEnv,
    appName: appEnv === 'production' ? brand.appName : summary.appName,
    bundleId: brand.bundleId,
    version: brand.iosVersion ?? brand.appVersion,
    buildNumber: String(brand.iosBuildNumber),
    appleTeamId: brand.appleTeamId,
    appStoreId: brand.iosAppStoreId,
    apiHost: backend.apiHost,
    socketUrl: backend.socketUrl,
  };
  for (const key of Object.keys(expected) as (keyof typeof expected)[]) {
    if (summary[key] !== expected[key]) {
      problems.push(`${key} is ${String(summary[key])}, expected ${expected[key]}`);
    }
  }

  if (appEnv !== 'production' && summary.appName === brand.appName) {
    problems.push(`a ${appEnv} build must not be named "${brand.appName}"`);
  }
  if (!brand.appleTeamId) problems.push('appleTeamId is not set in brand.config.ts');
  if (typeof extra.env?.clientToken !== 'string' || !extra.env.clientToken) {
    problems.push('client token is missing');
  }
  if (!summary.push) {
    problems.push('push is off: brand/firebase files are missing or do not list the production id');
  }
  if (firebaseBundleId !== brand.bundleId) {
    problems.push(
      `GoogleService-Info.plist is for ${firebaseBundleId}, expected ${brand.bundleId}`,
    );
  }
  if (!config.ios?.entitlements?.['aps-environment']) {
    problems.push('the push notification entitlement (aps-environment) is missing');
  }
  const modes: unknown = config.ios?.infoPlist?.UIBackgroundModes;
  if (!Array.isArray(modes) || !modes.includes('remote-notification')) {
    problems.push('the remote-notification background mode is missing');
  }
  if (!summary.googleMapsIos) problems.push('GOOGLE_MAPS_IOS_KEY is not set');
  return problems;
}
