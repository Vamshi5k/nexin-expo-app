import type { ExpoConfig } from 'expo/config';

import { resolveEnv } from '../../brand/env';
import type { BrandConfig } from '../../brand/schema';

export type ReleaseSummary = {
  appEnv: unknown;
  androidPackage: string | undefined;
  versionName: string | undefined;
  versionCode: number | undefined;
  apiHost: unknown;
  socketUrl: unknown;
  push: boolean;
  googleMapsAndroid: boolean;
};

type Extra = {
  appEnv?: unknown;
  env?: { apiHost?: unknown; socketUrl?: unknown; clientToken?: unknown };
  push?: { enabled?: unknown };
  maps?: { googleOnAndroid?: unknown };
};

// Only non-secret fields: no client token, no API keys.
export function releaseSummary(config: ExpoConfig): ReleaseSummary {
  const extra = (config.extra ?? {}) as Extra;
  return {
    appEnv: extra.appEnv,
    androidPackage: config.android?.package,
    versionName: config.version,
    versionCode: config.android?.versionCode,
    apiHost: extra.env?.apiHost,
    socketUrl: extra.env?.socketUrl,
    push: extra.push?.enabled === true,
    googleMapsAndroid: extra.maps?.googleOnAndroid === true,
  };
}

// Why a resolved config must not be built and uploaded as the production Android app.
export function androidReleaseProblems(config: ExpoConfig, brand: BrandConfig): string[] {
  const extra = (config.extra ?? {}) as Extra;
  const summary = releaseSummary(config);
  const production = resolveEnv('production');
  const nonProductionHosts = [resolveEnv('development'), resolveEnv('staging')]
    .flatMap(e => [e.apiHost, e.socketUrl])
    .filter(url => url !== production.apiHost && url !== production.socketUrl);
  const problems: string[] = [];

  if (summary.appEnv !== 'production') {
    problems.push(`APP_ENV resolved to "${String(summary.appEnv)}", expected "production"`);
  }
  if (summary.androidPackage !== brand.androidPackage) {
    problems.push(`package is ${summary.androidPackage}, expected ${brand.androidPackage}`);
  }
  if (summary.versionCode !== brand.androidVersionCode) {
    problems.push(`versionCode is ${summary.versionCode}, expected ${brand.androidVersionCode}`);
  }
  if (summary.versionName !== brand.appVersion) {
    problems.push(`version is ${summary.versionName}, expected ${brand.appVersion}`);
  }
  for (const [name, url] of [
    ['apiHost', summary.apiHost],
    ['socketUrl', summary.socketUrl],
  ] as const) {
    if (typeof url !== 'string' || !url.startsWith('https://')) {
      problems.push(`${name} is not an https URL`);
    } else if (nonProductionHosts.includes(url)) {
      problems.push(`${name} is a development/staging host (${url})`);
    }
  }
  if (typeof extra.env?.clientToken !== 'string' || !extra.env.clientToken) {
    problems.push('client token is missing');
  }
  if (!summary.push) {
    problems.push('push is off: brand/firebase files are missing or do not list the production id');
  }
  if (!summary.googleMapsAndroid) {
    problems.push('GOOGLE_MAPS_ANDROID_KEY is not set, so the station map cannot load');
  }
  return problems;
}
