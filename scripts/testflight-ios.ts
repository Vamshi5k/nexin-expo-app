/**
 * Archives the generated ios/ project, or uploads that archive to TestFlight for internal
 * testers only. Usage: npm run testflight:ios:archive, then npm run testflight:ios:upload.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import brandConfig from '../brand/brand.config';
import { parseBrand } from '../brand/schema';

import { internalExportOptions, testArchiveProblem } from './lib/testflight';

const IOS = join(__dirname, '../ios');
const ARCHIVE = join(IOS, 'build/testflight.xcarchive');
const xcodebuild = (args: string[]) => execFileSync('xcodebuild', args, { stdio: 'inherit' });

function fail(message: string): never {
  process.stderr.write(`error: ${message}\n`);
  process.exit(1);
}

function archive() {
  const workspace = readdirSync(IOS).find(name => name.endsWith('.xcworkspace'));
  if (!workspace) fail('ios/ has no workspace. Run npm run testflight:ios:pods first.');

  xcodebuild([
    'archive',
    ...['-workspace', join(IOS, workspace)],
    ...['-scheme', workspace.replace('.xcworkspace', '')],
    ...['-configuration', 'Release'],
    ...['-destination', 'generic/platform=iOS'],
    ...['-archivePath', ARCHIVE],
    '-allowProvisioningUpdates',
  ]);
}

function upload() {
  const apps = join(ARCHIVE, 'Products/Applications');
  const app = existsSync(apps) && readdirSync(apps).find(name => name.endsWith('.app'));
  if (!app) fail('no archive found. Run npm run testflight:ios:archive first.');

  const appConfig = readFileSync(join(apps, app, 'EXConstants.bundle/app.config'), 'utf8');
  const problem = testArchiveProblem(JSON.parse(appConfig));
  if (problem) fail(problem);

  const { appleTeamId } = parseBrand(brandConfig);
  if (!appleTeamId) fail('appleTeamId is not set in brand.config.ts');
  const options = join(IOS, 'build/testflight-export.plist');
  writeFileSync(options, internalExportOptions(appleTeamId));

  xcodebuild([
    '-exportArchive',
    ...['-archivePath', ARCHIVE],
    ...['-exportOptionsPlist', options],
    ...['-exportPath', join(IOS, 'build/testflight-export')],
    '-allowProvisioningUpdates',
  ]);
}

const action = process.argv[2];
if (action === 'archive') archive();
else if (action === 'upload') upload();
else fail('expected "archive" or "upload"');
