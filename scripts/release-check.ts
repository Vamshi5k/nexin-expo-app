/**
 * Preflight for a local production Android release: resolves the Expo config exactly as
 * prebuild and the Gradle JS bundle step will (Expo CLI, .env loaded, shell values win) and
 * stops if it is not the production app. Prints no tokens or keys.
 * Usage: npm run release:android:check (the release:android:* scripts run it first).
 */
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

import type { ExpoConfig } from 'expo/config';

import brandConfig from '../brand/brand.config';
import { parseBrand } from '../brand/schema';

import { androidReleaseProblems, releaseSummary } from './lib/release-check';

const ROOT = join(__dirname, '..');

if (process.env.APP_ENV !== 'production') {
  process.stderr.write('error Run with APP_ENV=production (use the release:android:* scripts).\n');
  process.exit(1);
}

const json = execFileSync('npx', ['expo', 'config', '--type', 'public', '--json'], {
  cwd: ROOT,
  env: process.env,
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'inherit'],
});
const config = JSON.parse(json) as ExpoConfig;
const problems = androidReleaseProblems(config, parseBrand(brandConfig));

for (const [key, value] of Object.entries(releaseSummary(config))) {
  process.stdout.write(`${key.padEnd(18)} ${String(value)}\n`);
}
if (problems.length) {
  for (const p of problems) process.stderr.write(`error ${p}\n`);
  process.stderr.write(`\nrelease check failed with ${problems.length} error(s).\n`);
  process.exit(1);
}
process.stdout.write('release check passed: production Android config.\n');
