// Release builds from Xcode bundle with the APP_ENV this project was generated for, not the one
// in .env, and the store app is checked first. Runs on every prebuild.
import { withDangerousMod, withXcodeProject, type ConfigPlugin } from 'expo/config-plugins';
import type { XcodeProject } from 'expo/config-plugins';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const ENV_MARK = '# @release-env';
export const CHECK_PHASE = 'Check release config';

export type IosReleaseEnvProps = { appEnv: string; bundleId: string };

// Debug builds keep following .env. Expo CLI's marker would make APP_ENV fall back to .env.
export function applyReleaseEnv(src: string, appEnv: string): string {
  if (src.includes(ENV_MARK)) return src;
  return `${src.trimEnd()}

${ENV_MARK}
if [[ -n "$CONFIGURATION" && "$CONFIGURATION" != *Debug* ]]; then
  export APP_ENV=${appEnv}
  unset __EXPO_ENV_LOADED
fi
`;
}

const checkScript = ({ appEnv, bundleId }: IosReleaseEnvProps) => `set -e
if [[ "$CONFIGURATION" = *Debug* || "$PRODUCT_BUNDLE_IDENTIFIER" != "${bundleId}" ]]; then
  exit 0
fi
for file in "$SRCROOT/.xcode.env" "$SRCROOT/.xcode.env.local"; do
  if [[ -f "$file" ]]; then source "$file"; fi
done
cd "$SRCROOT/.."
"$NODE_BINARY" --import tsx scripts/release-check-ios.ts --native --env=${appEnv}
`;

export function addReleaseCheck(project: XcodeProject, props: IosReleaseEnvProps): XcodeProject {
  const { uuid } = project.getFirstTarget();
  const phases = project.pbxNativeTargetSection()[uuid].buildPhases;
  if (phases.some((p: { comment: string }) => p.comment === CHECK_PHASE)) return project;

  const { buildPhase } = project.addBuildPhase([], 'PBXShellScriptBuildPhase', CHECK_PHASE, uuid, {
    shellPath: '/bin/bash',
    shellScript: checkScript(props),
  });
  buildPhase.alwaysOutOfDate = 1;
  // First, so a wrong build stops before anything is compiled or bundled.
  phases.unshift(phases.pop());
  return project;
}

const withIosReleaseEnv: ConfigPlugin<IosReleaseEnvProps> = (config, props) => {
  const withCheck = withXcodeProject(config, mod => {
    mod.modResults = addReleaseCheck(mod.modResults, props);
    return mod;
  });
  return withDangerousMod(withCheck, [
    'ios',
    mod => {
      const file = join(mod.modRequest.platformProjectRoot, '.xcode.env');
      writeFileSync(file, applyReleaseEnv(readFileSync(file, 'utf8'), props.appEnv));
      return mod;
    },
  ]);
};

export default withIosReleaseEnv;
