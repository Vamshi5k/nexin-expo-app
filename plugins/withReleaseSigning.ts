// Release signing for local builds: the upload key from ~/.gradle/gradle.properties, never the
// debug key. Runs on every prebuild, so it survives `expo prebuild --clean`.
import { withAppBuildGradle, type ConfigPlugin } from 'expo/config-plugins';

export const SIGNING_MARK = '// @release-signing';

export const UPLOAD_KEY_PROPERTIES = [
  'MYAPP_UPLOAD_STORE_FILE',
  'MYAPP_UPLOAD_STORE_PASSWORD',
  'MYAPP_UPLOAD_KEY_ALIAS',
  'MYAPP_UPLOAD_KEY_PASSWORD',
] as const;

export type ReleaseSigningProps = { appEnv: string };

type Block = { open: number; close: number };

// The `{ ... }` of the first `name {` between from and to, matching nested braces.
function findBlock(src: string, name: string, from = 0, to = src.length): Block | null {
  const pattern = new RegExp(`(^|[^\\w.])${name}\\s*\\{`, 'g');
  pattern.lastIndex = from;
  const match = pattern.exec(src);
  if (!match || match.index >= to) return null;

  const open = match.index + match[0].length - 1;
  let depth = 0;
  for (let i = open; i < to; i++) {
    if (src[i] === '{') depth++;
    if (src[i] === '}' && --depth === 0) return { open, close: i };
  }
  return null;
}

const body = (src: string, block: Block) => src.slice(block.open, block.close + 1);

const templateChanged = (detail: string) =>
  new Error(
    `withReleaseSigning: android/app/build.gradle no longer matches the Expo template (${detail}). ` +
      'Check the new template and update plugins/withReleaseSigning.ts before building a release.',
  );

const SIGNING_CONFIG = `        release { ${SIGNING_MARK}
            // Values are checked by verifyReleaseSigning, so debug builds work without them.
            def uploadStoreFile = findProperty('MYAPP_UPLOAD_STORE_FILE')?.toString()?.trim()
            if (uploadStoreFile) {
                storeFile file(uploadStoreFile)
            }
            storePassword findProperty('MYAPP_UPLOAD_STORE_PASSWORD')?.toString()
            keyAlias findProperty('MYAPP_UPLOAD_KEY_ALIAS')?.toString()
            keyPassword findProperty('MYAPP_UPLOAD_KEY_PASSWORD')?.toString()
        }
`;

// Groovy without "${}" so it can sit in a raw template; "\n" stays for Groovy to read.
const guard = (appEnv: string) => String.raw`
${SIGNING_MARK} guard. Every release APK and AAB task depends on verifyReleaseSigning, whichever
// command started the build (assembleRelease, bundleRelease, expo run:android --variant release).
def releaseSigningProblems = []
def uploadKeyProperties = [${UPLOAD_KEY_PROPERTIES.map(p => `'${p}'`).join(', ')}]
uploadKeyProperties.each { name ->
    if (!findProperty(name)?.toString()?.trim()) {
        releaseSigningProblems << (name + ' is not set in ~/.gradle/gradle.properties')
    }
}
def releaseStoreFile = findProperty('MYAPP_UPLOAD_STORE_FILE')?.toString()?.trim()
if (releaseStoreFile && !file(releaseStoreFile).isFile()) {
    releaseSigningProblems << 'MYAPP_UPLOAD_STORE_FILE does not point to a keystore file'
}
// The JS bundle reads APP_ENV at build time; a mismatch would ship the wrong backend.
def releaseAppEnv = providers.environmentVariable('APP_ENV').getOrElse('')
if (releaseAppEnv != '${appEnv}') {
    releaseSigningProblems << ("APP_ENV is '" + releaseAppEnv + "' but this project was generated for '${appEnv}'. Run release builds with APP_ENV=${appEnv}.")
}

def verifyReleaseSigning = tasks.register('verifyReleaseSigning') {
    group = 'verification'
    description = 'Fails a release build that would not be signed with the upload key.'
    def problems = releaseSigningProblems
    doLast {
        if (problems) {
            throw new GradleException('Release signing check failed (debug builds are not affected):\n  - ' + problems.join('\n  - '))
        }
    }
}

tasks.configureEach { task ->
    if (task.name ==~ /(validateSigning|package|sign)Release(Bundle)?/) {
        task.dependsOn(verifyReleaseSigning)
    }
}
`;

const DEBUG_SIGNING = /signingConfig\s+signingConfigs\.debug\b/g;
const RELEASE_SIGNING = /signingConfig\s+signingConfigs\.release\b/;

export function applyReleaseSigning(src: string, { appEnv }: ReleaseSigningProps): string {
  const android = findBlock(src, 'android');
  if (!android) throw templateChanged('no android block');

  const signing = findBlock(src, 'signingConfigs', android.open, android.close);
  const buildTypes = findBlock(src, 'buildTypes', android.open, android.close);
  if (!signing || !buildTypes) throw templateChanged('no signingConfigs or buildTypes block');

  const debugType = findBlock(src, 'debug', buildTypes.open, buildTypes.close);
  const releaseType = findBlock(src, 'release', buildTypes.open, buildTypes.close);
  if (!debugType || !releaseType) throw templateChanged('no debug or release build type');
  if (!findBlock(src, 'debug', signing.open, signing.close)) {
    throw templateChanged('no debug signing config');
  }
  if (!body(src, debugType).match(DEBUG_SIGNING)) {
    throw templateChanged('debug build type is not signed with the debug key');
  }

  if (src.includes(SIGNING_MARK)) {
    const done =
      RELEASE_SIGNING.test(body(src, releaseType)) &&
      !body(src, releaseType).match(DEBUG_SIGNING) &&
      src.includes(`${SIGNING_MARK} guard`);
    if (!done) throw templateChanged('release signing is only partly applied');
    return src;
  }

  if (findBlock(src, 'release', signing.open, signing.close)) {
    throw templateChanged('a release signing config already exists');
  }
  const releaseSigning = body(src, releaseType).match(DEBUG_SIGNING) ?? [];
  if (releaseSigning.length !== 1) {
    throw templateChanged('release build type should have exactly one debug signingConfig line');
  }

  // Edit from the end of the file backwards so earlier offsets stay valid.
  const releaseBody = body(src, releaseType).replace(
    DEBUG_SIGNING,
    'signingConfig signingConfigs.release',
  );
  let out = src.slice(0, releaseType.open) + releaseBody + src.slice(releaseType.close + 1);
  const closingLine = out.lastIndexOf('\n', signing.close) + 1;
  out = out.slice(0, closingLine) + SIGNING_CONFIG + out.slice(closingLine);
  return out.trimEnd() + '\n' + guard(appEnv);
}

const withReleaseSigning: ConfigPlugin<ReleaseSigningProps> = (config, props) =>
  withAppBuildGradle(config, mod => {
    if (mod.modResults.language !== 'groovy') {
      throw templateChanged(`expected a Groovy build.gradle, got ${mod.modResults.language}`);
    }
    mod.modResults.contents = applyReleaseSigning(mod.modResults.contents, props);
    return mod;
  });

export default withReleaseSigning;
