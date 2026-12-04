/**
 * Preflight for a local iOS build: resolves the config prebuild would generate and stops if it
 * is not the production app, or the test build named by `--env=`. Prints no tokens or keys.
 * Usage: npm run release:ios:check or testflight:ios:check. `--native` also checks the generated ios/ project; the
 * Xcode build phase from plugins/withIosReleaseEnv.ts runs it that way.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import type { ExpoConfig } from 'expo/config';

import brandConfig from '../brand/brand.config';
import { resolveAppEnv } from '../brand/env';
import { parseBrand } from '../brand/schema';

import { iosReleaseProblems, iosReleaseSummary } from './lib/ios-release-check';
import { readIdentities, readStoreProfiles, signingReport } from './lib/ios-signing';

const ROOT = join(__dirname, '..');

const envArg = process.argv.find(arg => arg.startsWith('--env='));
const appEnv = resolveAppEnv(envArg?.slice('--env='.length) ?? 'production');

if (process.env.APP_ENV !== appEnv) {
  process.stderr.write(
    `error: APP_ENV is "${process.env.APP_ENV}", expected "${appEnv}" (use the release:ios:* or testflight:ios:* scripts).\n`,
  );
  process.exit(1);
}

const plistValue = (file: string, key: string): string | null => {
  try {
    return execFileSync('plutil', ['-extract', key, 'raw', '-o', '-', file], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null;
  }
};

// The generated project goes stale when brand.config.ts changes after prebuild.
function nativeProblems(bundleId: string, version: string, buildNumber: string): string[] {
  const ios = join(ROOT, 'ios');
  const project = existsSync(ios) && readdirSync(ios).find(name => name.endsWith('.xcodeproj'));
  const prebuild = `npm run ${appEnv === 'production' ? 'release' : 'testflight'}:ios:prebuild`;
  if (!project) return [`ios/ has no Xcode project. Run ${prebuild}.`];

  const pbxproj = readFileSync(join(ios, project, 'project.pbxproj'), 'utf8');
  const ids = [...pbxproj.matchAll(/PRODUCT_BUNDLE_IDENTIFIER = "?([^";]+)"?;/g)].map(m => m[1]);
  // Every APP_ENV has the same bundle id, so this is what tells the projects apart.
  const env = readFileSync(join(ios, '.xcode.env'), 'utf8');
  const infoPlist = join(ios, project.replace('.xcodeproj', ''), 'Info.plist');
  const current =
    ids.length > 0 &&
    ids.every(id => id === bundleId) &&
    env.includes(`export APP_ENV=${appEnv}\n`) &&
    plistValue(infoPlist, 'CFBundleShortVersionString') === version &&
    plistValue(infoPlist, 'CFBundleVersion') === buildNumber;
  return current
    ? []
    : [
        `ios/ was not generated for ${appEnv} ${bundleId} ${version} (${buildNumber}). Run ${prebuild}.`,
      ];
}

// Not npx: Xcode build phases have no node on their PATH.
const json = execFileSync(
  process.execPath,
  [require.resolve('expo/bin/cli'), 'config', '--type', 'introspect', '--json'],
  { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] },
);
const config = JSON.parse(json) as ExpoConfig;
const brand = parseBrand(brandConfig);
const firebaseFile = config.ios?.googleServicesFile;
const firebaseBundleId = firebaseFile ? plistValue(resolve(ROOT, firebaseFile), 'BUNDLE_ID') : null;

const team = brand.appleTeamId ?? '';
const identities = readIdentities();
const profiles = readStoreProfiles(team, brand.bundleId);
const signing = signingReport(team, identities, profiles);

const problems = [
  ...iosReleaseProblems(config, brand, firebaseBundleId, appEnv),
  ...signing.problems,
  ...(process.argv.includes('--native')
    ? nativeProblems(
        brand.bundleId,
        brand.iosVersion ?? brand.appVersion,
        String(brand.iosBuildNumber),
      )
    : []),
];

const summary = {
  ...iosReleaseSummary(config),
  firebaseBundleId,
  certificates:
    identities
      .filter(i => i.team === team)
      .map(i => i.name)
      .join(', ') || 'none',
  storeProfile: profiles.map(p => `${p.name} (push: ${p.push})`).join(', ') || 'none',
};
for (const [key, value] of Object.entries(summary)) {
  process.stdout.write(`${key.padEnd(18)} ${String(value)}\n`);
}
// "warning:" and "error:" also show up in Xcode's issue list.
for (const w of signing.warnings) process.stdout.write(`warning: ${w}\n`);
if (problems.length) {
  for (const p of problems) process.stderr.write(`error: ${p}\n`);
  process.stderr.write(`\nrelease check failed with ${problems.length} error(s).\n`);
  process.exit(1);
}
process.stdout.write(`release check passed: ${appEnv} iOS config.\n`);
