// TestFlight internal-only builds can't go to external testers or the App Store.
export const internalExportOptions = (teamId: string) => `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>method</key>
  <string>app-store-connect</string>
  <key>destination</key>
  <string>upload</string>
  <key>testFlightInternalTestingOnly</key>
  <true/>
  <key>manageAppVersionAndBuildNumber</key>
  <false/>
  <key>signingStyle</key>
  <string>automatic</string>
  <key>teamID</key>
  <string>${teamId}</string>
</dict>
</plist>
`;

// Why an archive must not be uploaded as a test build, from its embedded Expo config.
export function testArchiveProblem(appConfig: { extra?: { appEnv?: unknown } }): string | null {
  const appEnv = appConfig.extra?.appEnv;
  return appEnv === 'development' || appEnv === 'staging'
    ? null
    : `the archive was built for "${String(appEnv)}", not a test backend`;
}
