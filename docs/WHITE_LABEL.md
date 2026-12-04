# White-label guide

This repo is a template. Each client gets its own repo created from it. **A client repo changes
only `brand/` and its EAS environment variables.** Anything else is a template change: make it
here and pull it into client repos.

## The `brand/` folder

| File                     | What it holds                                                                                                                                                                                                                                                                                       |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `brand.config.ts`        | App name, slug, scheme, bundle id / package, App Store id (optional, update prompt), domains, delete-account URL, colours, connector colours, font, locale, currency, phone rules, tax model, top-up and quick-charge amounts, default map region, fallback feature flags, EAS project id and owner |
| `env.ts`                 | API host, socket URL and client token for `development`, `staging` and `production`                                                                                                                                                                                                                 |
| `map-style.json`         | Google Maps style array                                                                                                                                                                                                                                                                             |
| `assets/`                | `icon.png` (1024²), `adaptive-icon.png` (1024², Android foreground), `notification-icon.png` (96², white on transparent), `splash.png` and `logo.png` (≥ 512 px wide)                                                                                                                               |
| `fonts/`                 | `Regular.otf`, `Medium.otf`, `SemiBold.otf`, `Bold.otf` of the brand font. Registered as `<fontFamily>-<Weight>` (e.g. `Inter-SemiBold`)                                                                                                                                                            |
| `firebase/` (gitignored) | Optional local copies of `google-services.json` / `GoogleService-Info.plist`                                                                                                                                                                                                                        |
| `schema.ts`, `lib/`      | The contract and its helpers (e.g. contrast maths). **Template-owned: do not edit in a client repo.**                                                                                                                                                                                               |

After any change run `npm run brand:check`. It validates the config against the schema, checks
every asset exists at the right size, and fails if any value still contains `CHANGE_ME`.

## Build-time vs runtime values

**Build-time** values are baked into the binary from `brand/` by `app.config.ts`. Changing them
needs a new build. The native ones cannot be changed any other way:

- App name, slug, scheme, bundle id / package, deep-link domains, icons and splash
- Colours, font, locale, currency, phone rules, tax model, amounts, default map region
- API host, socket URL and client token (per `APP_ENV`)

**Runtime** values come from `GET /client/info` (via `useClientConfig()`) and **win over** the
build-time fallbacks:

- Brand name and logo shown in the UI
- Legal and support URLs (`brand.links.{terms, privacy, support}` are the optional build-time
  fallbacks; runtime values must be http(s) or they are ignored)
- Login type
- Feature flags: `fleetFeature`, `couponFeature`. When a flag is off, its UI and routes are
  fully hidden. `brand.features` is only used until `/client/info` has loaded.

## How app code reads brand values

- `src/` reads brand values **only** through `@/core/config` (`brand`, `env`, `APP_ENV`,
  `API_URL`, `SOCKET_URL`, `CLIENT_TOKEN`). Never import `brand/brand.config.ts` from `src/`.
- Nothing in `src/` may hard-code a brand name, colour, URL, host, token, bundle id, scheme, phone
  regex, currency, locale, map region or amount limit.
- Need a new brand-specific value? Add it to `brand/schema.ts` **with a default** (so existing
  client repos keep building), then read it from `brand`.

## Environments

`APP_ENV` (`development` | `staging` | `production`) is set by the `eas.json` profile and
defaults to `development` locally. iOS keeps one bundle id, so every build uses the same Firebase
app and TestFlight, and replaces the others on a phone. Android ids get a suffix, so all three can
be installed side by side:

| APP_ENV     | iOS bundle id | Android package | Scheme             | Name suffix |
| ----------- | ------------- | --------------- | ------------------ | ----------- |
| development | `<id>`        | `<id>.dev`      | `<scheme>-dev`     | (Dev)       |
| staging     | `<id>`        | `<id>.staging`  | `<scheme>-staging` | (Stg)       |
| production  | `<id>`        | `<id>`          | `<scheme>`         | none        |

On iOS, opening a build for another `APP_ENV` signs the user out and clears cached server data.
Firebase apps, Google Maps key restrictions and store listings must be registered for each id
you ship.

## Local Android release (no EAS)

`.env` stays on `development`. Every release script sets `APP_ENV=production` itself and first
runs `release:android:check`, which resolves the config through Expo CLI and stops unless the
package, `androidVersionCode`, version, backend hosts, push and Maps key are production ones.

```bash
npm run release:android:check     # preflight only
npm run release:android:prebuild  # expo prebuild --platform android --clean --no-install
npm run release:android:signing   # verifyReleaseSigning + signingReport
npm run release:android:apk       # signed app-release.apk
npm run release:android:aab       # signed app-release.aab for Play
```

- `androidVersionCode` in `brand.config.ts` is required. Raise it above every code on every
  Play track before each upload.
- Signing comes from `plugins/withReleaseSigning.ts`, applied on every prebuild. Release uses
  the upload key from the `MYAPP_UPLOAD_STORE_FILE`, `MYAPP_UPLOAD_STORE_PASSWORD`,
  `MYAPP_UPLOAD_KEY_ALIAS` and `MYAPP_UPLOAD_KEY_PASSWORD` properties in
  `~/.gradle/gradle.properties`; debug keeps the debug key and needs none of them.
- Every release APK/AAB task depends on `verifyReleaseSigning`, which fails when a property is
  missing, the keystore file is missing, or `APP_ENV` differs from the env the project was
  prebuilt for (Android Studio builds without it fail too). Release never falls back to debug.
- The plugin throws if the Expo Gradle template changes shape; `tests/config` reads the
  template from the installed `expo` package, so an SDK upgrade shows it in CI.

## Local iOS release (Xcode, no EAS)

`.env` stays on `development`, as for Android.

```bash
npm run release:ios:check     # preflight only
npm run release:ios:prebuild  # expo prebuild --platform ios --clean --no-install
npm run release:ios:pods      # pod install, once ios/ is the production project
open ios/*.xcworkspace        # Product > Archive, then Distribute App
```

- `iosBuildNumber` in `brand.config.ts` is required. Raise it for each App Store Connect upload
  of a version. `iosVersion` overrides `appVersion` on iOS only; `appleTeamId` signs the project.
  Change them in `brand.config.ts`, not in Xcode, then run `release:ios:prebuild` again.
- `plugins/withIosReleaseEnv.ts` runs on every prebuild. Release builds bundle with the `APP_ENV`
  the project was generated for, and a "Check release config" build phase stops a Release
  build that has the wrong backend, version or push setup.
- The push entitlement is generated as `development`; exporting with the App Store profile turns
  it into `production`. Check the exported app with `codesign -d --entitlements - <App>.app`.
- `release:ios:prebuild` replaces `ios/`. For development again, run
  `npx expo prebuild --platform ios --clean`.

## iOS TestFlight builds with the test backend

```bash
npm run testflight:ios:prebuild
npm run testflight:ios:pods
npm run testflight:ios:archive
npm run testflight:ios:upload   # TestFlight, internal testers only
```

- `testflight:ios:upload` sets Apple's internal-only option, so the build can't go to external
  testers or the App Store. From Xcode's Organizer, choose **TestFlight Internal Only** yourself.
- Test and production uploads share build numbers: raise `iosBuildNumber` before every upload.

## EAS environment variables

See `.env.example` for the full list. In short:

- `GOOGLE_MAPS_ANDROID_KEY`, `GOOGLE_MAPS_IOS_KEY`: sensitive.
- `GOOGLE_SERVICES_JSON`, `GOOGLE_SERVICE_INFO_PLIST`: **file** variables.
- `API_HOST`, `SOCKET_URL`, `CLIENT_TOKEN`: optional overrides of `brand/env.ts`.

## New client checklist

1. Create the repo from this template.
2. Edit `brand/brand.config.ts`, `brand/env.ts`, `brand/map-style.json` and `brand/assets/`.
3. `eas init`, then put the project id and owner in `brand.config.ts`.
4. Create Firebase apps for each bundle id and upload the config files as EAS file variables.
5. Set the Google Maps keys as EAS variables.
6. `npm run brand:check && npm run typecheck && npm test`.
7. `eas build --profile development`.
