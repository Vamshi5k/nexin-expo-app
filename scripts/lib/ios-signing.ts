// Reads this Mac's signing certificates and provisioning profiles. Never touches private keys.
import { execFileSync } from 'node:child_process';
import { X509Certificate } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export type SigningIdentity = { name: string; team: string };
export type StoreProfile = { name: string; push: string | undefined; expires: string };

const PROFILE_DIRS = [
  'Library/Developer/Xcode/UserData/Provisioning Profiles',
  'Library/MobileDevice/Provisioning Profiles',
].map(dir => join(homedir(), dir));

const run = (cmd: string, args: string[], input?: string) =>
  execFileSync(cmd, args, { encoding: 'utf8', input, stdio: ['pipe', 'pipe', 'ignore'] });

const field = (subject: string, key: string) =>
  subject
    .split('\n')
    .find(line => line.startsWith(`${key}=`))
    ?.slice(key.length + 1) ?? '';

export function readIdentities(): SigningIdentity[] {
  const usable = run('security', ['find-identity', '-v', '-p', 'codesigning']);
  const pems =
    run('security', ['find-certificate', '-a', '-p']).match(
      /-----BEGIN CERTIFICATE-----[^-]+-----END CERTIFICATE-----/g,
    ) ?? [];

  const found = new Map<string, SigningIdentity>();
  for (const pem of pems) {
    let cert: X509Certificate;
    try {
      cert = new X509Certificate(pem);
    } catch {
      continue; // Some system certificates use formats Node can't parse.
    }
    const sha1 = cert.fingerprint.replaceAll(':', '');
    if (!usable.includes(sha1)) continue;
    found.set(sha1, { name: field(cert.subject, 'CN'), team: field(cert.subject, 'OU') });
  }
  return [...found.values()];
}

// Unexpired App Store profiles for exactly this app.
export function readStoreProfiles(team: string, bundleId: string): StoreProfile[] {
  const files = PROFILE_DIRS.filter(dir => existsSync(dir)).flatMap(dir =>
    readdirSync(dir)
      .filter(name => name.endsWith('.mobileprovision'))
      .map(name => join(dir, name)),
  );

  return files.flatMap(file => {
    const plist = run('security', ['cms', '-D', '-i', file]);
    const extract = (key: string, format: string) =>
      run('plutil', ['-extract', key, format, '-o', '-', '-'], plist).trim();
    const entitlements = JSON.parse(extract('Entitlements', 'json')) as Record<string, unknown>;
    const expires = extract('ExpirationDate', 'raw');

    if (entitlements['application-identifier'] !== `${team}.${bundleId}`) return [];
    if (entitlements['beta-reports-active'] !== true) return [];
    if (new Date(expires) < new Date()) return [];
    const push = entitlements['aps-environment'] as string | undefined;
    return [{ name: extract('Name', 'raw'), push, expires }];
  });
}

export function signingReport(
  team: string,
  identities: SigningIdentity[],
  profiles: StoreProfile[],
): { problems: string[]; warnings: string[] } {
  const names = identities.filter(i => i.team === team).map(i => i.name);
  const problems: string[] = [];
  const warnings: string[] = [];

  if (!names.length) problems.push(`no signing certificate for team ${team} on this Mac`);
  if (!names.some(name => /^(Apple|iPhone) Distribution/.test(name))) {
    warnings.push(
      `no Apple Distribution certificate for team ${team} on this Mac: Xcode must create one or use cloud signing when exporting`,
    );
  }
  if (!profiles.length) {
    warnings.push('no App Store provisioning profile yet: Xcode creates it when exporting');
  } else if (!profiles.some(p => p.push === 'production')) {
    problems.push('the App Store provisioning profile does not allow production push');
  }
  return { problems, warnings };
}
