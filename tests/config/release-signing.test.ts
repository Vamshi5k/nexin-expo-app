/**
 * @jest-environment node
 */
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

import type { ExpoConfig } from 'expo/config';
import type { ExportedConfig } from 'expo/config-plugins';

import withReleaseSigning, {
  applyReleaseSigning,
  SIGNING_MARK,
  UPLOAD_KEY_PROPERTIES,
} from '../../plugins/withReleaseSigning';

// The app/build.gradle that `expo prebuild` writes for the installed Expo SDK. Read from the
// package itself, so an SDK upgrade that changes the template fails here, not at release time.
const TEMPLATE = execFileSync(
  'tar',
  [
    '-xzOf',
    join(__dirname, '../../node_modules/expo/template.tgz'),
    'package/android/app/build.gradle',
  ],
  { encoding: 'utf8' },
);

const PROD = { appEnv: 'production' };

// The text of the first `name { ... }` block inside the given parent block.
function block(src: string, parent: string, name: string): string {
  const start = src.indexOf(`${parent} {`);
  const from = src.indexOf(`${name} {`, start);
  let depth = 0;
  for (let i = src.indexOf('{', from); i < src.length; i++) {
    if (src[i] === '{') depth++;
    if (src[i] === '}' && --depth === 0) return src.slice(from, i + 1);
  }
  throw new Error(`no ${parent} > ${name} block`);
}

describe('withReleaseSigning', () => {
  const patched = applyReleaseSigning(TEMPLATE, PROD);

  it('patches the installed Expo template, which still signs release with the debug key', () => {
    expect(block(TEMPLATE, 'buildTypes', 'release')).toMatch(/signingConfig signingConfigs\.debug/);
    expect(patched).toContain(SIGNING_MARK);
  });

  it('is idempotent', () => {
    expect(applyReleaseSigning(patched, PROD)).toBe(patched);
  });

  it('leaves debug signing unchanged', () => {
    expect(block(patched, 'signingConfigs', 'debug')).toBe(
      block(TEMPLATE, 'signingConfigs', 'debug'),
    );
    expect(block(patched, 'buildTypes', 'debug')).toBe(block(TEMPLATE, 'buildTypes', 'debug'));
    expect(block(patched, 'buildTypes', 'debug')).toMatch(/signingConfig signingConfigs\.debug/);
  });

  it('signs the release build type with the release config, never the debug one', () => {
    const release = block(patched, 'buildTypes', 'release');
    expect(release).toMatch(/signingConfig signingConfigs\.release/);
    expect(release).not.toMatch(/signingConfigs\.debug/);
  });

  it('reads the upload key only from the MYAPP_UPLOAD_* Gradle properties', () => {
    const release = block(patched, 'signingConfigs', 'release');
    expect(release).toContain('storeFile file(uploadStoreFile)');
    expect(release).toContain("findProperty('MYAPP_UPLOAD_STORE_FILE')");
    expect(release).toContain("storePassword findProperty('MYAPP_UPLOAD_STORE_PASSWORD')");
    expect(release).toContain("keyAlias findProperty('MYAPP_UPLOAD_KEY_ALIAS')");
    expect(release).toContain("keyPassword findProperty('MYAPP_UPLOAD_KEY_PASSWORD')");
    expect(release).not.toMatch(/(storePassword|keyPassword|keyAlias)\s+['"]/);
  });

  describe('missing credentials cannot produce a debug-signed release', () => {
    const guard = patched.slice(patched.indexOf(`${SIGNING_MARK} guard`));

    it('checks all four properties and that the keystore file exists', () => {
      for (const name of UPLOAD_KEY_PROPERTIES) expect(guard).toContain(`'${name}'`);
      expect(guard).toContain('!file(releaseStoreFile).isFile()');
    });

    it('runs before every release APK and AAB task, whatever command was typed', () => {
      expect(guard).toContain('/(validateSigning|package|sign)Release(Bundle)?/');
      expect(guard).toContain('task.dependsOn(verifyReleaseSigning)');
      expect(guard).not.toContain('startParameter');
      for (const task of [
        'validateSigningRelease',
        'packageRelease',
        'packageReleaseBundle',
        'signReleaseBundle',
      ]) {
        expect(task).toMatch(/^(validateSigning|package|sign)Release(Bundle)?$/);
      }
      for (const task of ['packageDebug', 'validateSigningDebug', 'signDebugBundle']) {
        expect(task).not.toMatch(/^(validateSigning|package|sign)Release(Bundle)?$/);
      }
    });

    it('fails the release when APP_ENV differs from the env the project was generated for', () => {
      expect(guard).toContain("providers.environmentVariable('APP_ENV')");
      expect(guard).toContain("if (releaseAppEnv != 'production')");
      expect(applyReleaseSigning(TEMPLATE, { appEnv: 'staging' })).toContain(
        "if (releaseAppEnv != 'staging')",
      );
    });
  });

  describe('detects template changes instead of patching blindly', () => {
    it('throws when the release build type has no debug signingConfig line', () => {
      const changed = TEMPLATE.replace(
        /(release \{[\s\S]*?)signingConfig signingConfigs\.debug/,
        '$1signingConfig null',
      );
      expect(() => applyReleaseSigning(changed, PROD)).toThrow(
        /no longer matches the Expo template/,
      );
    });

    it('throws when signingConfigs is gone', () => {
      const changed = TEMPLATE.replace('signingConfigs {', 'signingConfigz {');
      expect(() => applyReleaseSigning(changed, PROD)).toThrow(/no signingConfigs/);
    });

    it('throws when a file is marked but only partly patched', () => {
      const partial = patched.replace(
        'signingConfig signingConfigs.release',
        'signingConfig signingConfigs.debug',
      );
      expect(() => applyReleaseSigning(partial, PROD)).toThrow(/only partly applied/);
    });

    it('throws when a release signing config already exists', () => {
      const changed = TEMPLATE.replace(
        /(signingConfigs \{\n)/,
        "$1        release {\n            storeFile file('x')\n        }\n",
      );
      expect(() => applyReleaseSigning(changed, PROD)).toThrow(/already exists/);
    });
  });

  describe('as an Expo config plugin', () => {
    type GradleMod = (c: unknown) => Promise<{ modResults: { contents: string } }>;
    const base: ExpoConfig = { name: 'Test', slug: 'test' };

    const runMod = (language: string) => {
      const config: ExportedConfig = withReleaseSigning(base, PROD);
      const mod = config.mods?.android?.appBuildGradle as GradleMod;
      return mod({
        ...config,
        modResults: { path: 'android/app/build.gradle', language, contents: TEMPLATE },
        modRequest: {
          projectRoot: '/',
          platformProjectRoot: '/android',
          modName: 'appBuildGradle',
          platform: 'android',
          introspect: false,
        },
      });
    };

    it('registers an app build.gradle mod that applies the patch', async () => {
      const result = await runMod('groovy');
      expect(result.modResults.contents).toBe(patched);
    });

    it('refuses a Kotlin build file', async () => {
      await expect(runMod('kt')).rejects.toThrow(/expected a Groovy build\.gradle/);
    });
  });
});
