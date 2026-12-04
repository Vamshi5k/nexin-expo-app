# Progress

Phase numbers follow the project prompts, not BLUEPRINT.md section 7:

| Phase  | Scope                                                                                     | Blueprint section 7       | Status                                                                              |
| ------ | ----------------------------------------------------------------------------------------- | ------------------------- | ----------------------------------------------------------------------------------- |
| 0      | Template and white-label brand layer                                                      | part of Phase 0           | Done                                                                                |
| 1      | Foundation (theme, UI kit, core api/session/storage, root layout) + UI refresh            | Phase 0                   | Done, tag `phase-1-done`                                                            |
| 2      | Client config and consumer auth (A1-A4, A9)                                               | Phase 1                   | Merged to `main`; device check open                                                 |
| fix    | Setup resume, fleet login (F1-F2), shared back button                                     | Phase 1 + part of Phase 8 | Merged to `main` (PR #3)                                                            |
| 2b     | First-run setup (A5-A8)                                                                   | Phase 2                   | Merged to `main`; device check open                                                 |
| 3a     | Tab bar and Map home (B0, B1)                                                             | Phase 3 (part)            | Merged to `main`                                                                    |
| 3b     | Station Details (B3)                                                                      | Phase 3 (part)            | Merged to `main`                                                                    |
| 3c     | Stations tab (B2)                                                                         | Phase 3 (part)            | Merged to `main`                                                                    |
| 4a     | Wallet, Wallet History, Add Money with Razorpay (D1-D3)                                   | Phase 5                   | Merged to `main`; real payment not run                                              |
| 7a, 7b | Profile tab and Edit Profile (E1, E2)                                                     | Phase 7 (part)            | Merged to `main`                                                                    |
| 4      | My Vehicles, Add and Edit Vehicle (E3-E5)                                                 | Phase 4                   | Merged to `main` (PR #8)                                                            |
| 7c     | Charging History and Invoice (E6, C5)                                                     | Phase 7 + Phase 6 (part)  | Merged to `main` (PR #8)                                                            |
| 7d, 7e | Favourite Spots and Notifications (E7, E8)                                                | Phase 7 (part)            | Merged to `main` (PR #8)                                                            |
| 6a     | Charging Summary (C2) and the map's nearby sheet                                          | Phase 6 (part)            | Merged to `main` (PR #9)                                                            |
| 6b     | Start, socket, QR Scanner, Active Charging, Session Summary, Auto Charge (C1, C3, C4, C6) | Phase 6 (rest)            | C1, start, socket, C3, stop, Resume bar merged; C4 and C6 on `feat/session-summary` |
| 8      | Fleet Home, Sessions, Invoice, Profile, Edit Profile (F3-F7)                              | Phase 8 (rest)            | Not started; Fleet Home is a placeholder                                            |
| 9      | Push (FCM), deep links, update prompt, Sentry, store builds                               | Phase 9                   | Not started                                                                         |

Dark mode, the grayscale map (`brand.mapStyle`) and Cruze EV's system appearance are merged
(PR #10).

## Pending

**Phase 6b: charging (the core flow)**

- C4 and C6 are built on `feat/session-summary`; not yet run on a device or against a real
  stop. Auto charge waits on #40 (PUT or POST).
- Run docs/SIMULATOR_CHECKLIST.md end to end and record the payloads in OPEN_QUESTIONS #34-#39.
- Starting a session stays development-only (`START_CHARGING_ENABLED`) until a real charger
  is tested; QR format and manual charger id wait on #30.

**Phase 8: fleet mode**

- Fleet Home, Sessions, Invoice, Profile and Edit Profile (F3-F7). Fleet Home only has Log out.

**Phase 9: push, deep links, release**

- `@react-native-firebase/messaging` (setup sends the native device token for now, #13),
  notification channels, foreground display and tap routing.
- Deep links and iOS Associated Domains; test every path while logged out.
- App update prompt from the backend `minVersion`; Sentry (not installed).
- EAS project id and owner (#2), store builds.
- iOS Google Maps key: set `GOOGLE_MAPS_IOS_KEY` (EAS secret) and rebuild. Without it iOS uses
  Apple Maps, which ignores custom styles: the grayscale and dark maps show only on Android,
  and iOS gets the `mutedStandard` map type instead. With the key, iOS switches to Google and
  the brand's `mapStyle` applies with no code change (`googleMapsOnIos` in src/core/config.ts).

**Smaller gaps**

- A returning user without location permission isn't sent to the permissions screen (2b).
- Notifications are marked read on the device only (#29); the Profile bell has no badge (#22).
- Station cards show the station's initial in the logo slot (#33).
- `ComingSoonScreen` is exported from the profile feature but unused.

**Not verified on a device**

- Real staging login and OTP (#9, #10), a real Razorpay payment, Charging Summary on iOS.

## Backend blockers

See docs/OPEN_QUESTIONS.md for the current behaviour of each.

| Blocks                        | Questions                                                                               |
| ----------------------------- | --------------------------------------------------------------------------------------- |
| Starting a session            | Test charger and a wallet that may be charged on dev (#31); server minimum amount (#32) |
| QR Scanner                    | Does a charger QR carry the database id or the display id? (#30)                        |
| Fleet mode                    | Does `/auth/refresh` refresh fleet tokens? (#8)                                         |
| In-app account deletion       | `DELETE /profile` and its OTP re-check (#19)                                            |
| Edit Profile                  | Email OTP (#20), `PUT /profile` field-error shape (#21)                                 |
| History                       | Session status codes (#27), duration unit (#28)                                         |
| Wallet History, Notifications | Server-side type filters (#18, #29), mark as read (#29)                                 |
| Map                           | Bounds or paging on `/station/locations` (#15)                                          |
| Push                          | Does the backend accept an APNs token on iOS? (#13)                                     |
| Login testing                 | A staging test number or fixed OTP (#10)                                                |

## Phase 0: Template and brand layer (done, 2026-11-23)

**Done**

- Tooling: expo-dev-client, typed routes, TS strict, `@/` → `src/` and `@brand/` → `brand/`
  aliases, ESLint (expo flat config + prettier), Prettier, Jest (jest-expo).
- Scripts: `typecheck`, `lint`, `test`, `brand:check`, `format`.
- `brand/`: zod schema, Cruze EV config, per-env endpoints, map style, assets.
- `scripts/brand-check.ts`: schema, `CHANGE_ME` scan, PNG size checks.
- `app.config.ts` replaces `app.json`; `.dev` / `.staging` variants install side by side.
- `src/core/config`: `env` and `brand`, validated at startup from `expoConfig.extra`.
- `eas.json` (development, development-simulator, staging, production), `.env.example`, `.gitignore`.
- `docs/WHITE_LABEL.md`; `docs/screen-audit.md` copied from the old app.

**Verified**: `brand:check`, `typecheck`, `lint`, `test` (21 tests), `expo prebuild --clean`, and
`eas.json` profiles parsed with `@expo/eas-json`.

**Deviations**

- `docs/BLUEPRINT.md` arrived at the end of the phase, so Phase 0 was built from the task brief
  and the old app. The old app lives at `../Cruzev_nexin_whitelable_app` (AGENTS.md updated).
- Routes live in `src/app/` (create-expo-app default), not `app/`.
- Template-owned helpers live in `brand/lib/` (contrast maths) next to `schema.ts`.
- `app.config.ts` imports `tsx/cjs` so Expo can load `brand/*.ts`. `tsx` is a dev dependency
  (EAS installs dev dependencies).
- Money fields in `brand.config.ts` are whole rupees and say so in their names (`minTopUpRupees`, `quickTopUpRupees`, `quickChargeRupees`); convert to paise in `src/`.
- `easProjectId` / `owner` are optional, so `brand:check` passes with a warning until `eas init`.
- `development` points at the staging backend.
- Added a `development-simulator` EAS profile for iOS simulator builds.
- `eas config` itself was not run (needs an Expo login).

**Phase 0 fixes**

- Scheme suffixes are `-dev` / `-staging` (e.g. `cruzeev-dev`).
- Adaptive icon rebuilt from the old app's Android launcher foreground, upscaled into the centre
  66% of 1024; background colour is `brand.adaptiveIcon.backgroundColor`.
- iOS icon flattened (no alpha channel); `brand:check` fails if `icon.png` has transparency.
- Splash settings (`brand.splash`: imageWidth, backgroundColor, optional darkBackgroundColor)
  feed the expo-splash-screen plugin.
- Money fields renamed: `minTopUpRupees`, `quickTopUpRupees`, `quickChargeRupees`. (The first
  attempt was a silent no-op; fixed in 2178188 with a test pinning the names.)
- `brand.appearance` (`system` | `light` | `dark`, default `system`). Cruze EV sets `light`
  until dark tokens exist.
- `colors.accentText` (optional; derived by darkening `primary` until 4.5:1 on white and
  `background`). Cruze EV: `#117A83`. `brand:check` checks accentText on light surfaces and
  that white or dark text passes on the accent fill.
- `docs/DESIGN.md` added and referenced from AGENTS.md.
- `docs/BLUEPRINT.md` added (notes block + sections 1-7).

**Open questions**: see `docs/OPEN_QUESTIONS.md`.

## Phase 1: Foundation (done, 2026-11-23, tag `phase-1-done`)

**Done**

- Dependencies for the stack in AGENTS.md; `src/core/log.ts`; console calls stripped in
  production builds.
- Theme: semantic palette derived from brand (light and dark), tokens, `ThemeProvider`, brand
  font files and loader (`brand:check` verifies them).
- UI kit (`src/ui`): Text, Pressable, Button, Input, FormInput, Card, Screen, Header,
  LargeTitleScroll, Skeleton, EmptyState, ErrorState, Badge, StatusChip, Sheet, Dialog,
  SegmentedControl, ListGroup/ListRow, connector icons, BrandLogo (build-time), themed toasts.
- `src/core/api`: axios client, single-flight 401 refresh, response envelope and typed errors.
- `src/core`: TanStack Query client, SecureStore and MMKV storage, legacy AsyncStorage token
  migration, Zustand session store, permissions helpers with a global blocked dialog, offline
  banner.
- Root layout with providers, splash held during bootstrap, global overlays.
- Dev UI kit gallery at `/dev/ui` (non-production builds only).

**Not done here (moved to Phase 2)**: `/client/info`, runtime logo, splash gate routing and
auth route groups.

### UI refresh (2026-11-23, merged in Phase 1)

**Done**

- Palette: light bg, surface, border and borderStrong are derived from neutrals by default.
  `brand.colors.background`, `surface` and `border` are now optional light-mode overrides;
  Cruze EV dropped its teal-tinted ones (`#F4FBFC`, `#C2EBEE`; `surface #FFFFFF` matched the
  default and was removed too).
- New optional `brand.colors.accentFill` (defaults to `primary`). onAccent is always computed.
  Cruze EV keeps `#00C8D0` with dark text `#0E2E31` (7.0:1).
- `brand:check` checks contrast on the rendered light and dark palettes
  (`scripts/lib/contrast-warnings.ts`, unit-tested) and warns if onAccent misses 4.5:1.
- Button: secondary is white + neutral border + dark text; `size` is `large` (52) | `medium`
  (44, was `small`); medium defaults to content width. Dialog cancel is secondary.
- Card: `elevation` is `flat` | `elevated` (was `floating`).
- New `ListGroup` / `ListRow` (src/ui/List.tsx).
- LargeTitleScroll: floating bar with blur on iOS (expo-blur), solid on Android.
- Input: sunken fill, brand focus border and ring.
- `ThemeScope` renders a subtree in a fixed scheme (gallery light/dark preview).
- Dev gallery and placeholder home restyled. DESIGN.md updated with these decisions.

**Deviations**: none from the approved plan. Dark mode is supported by every token and
component but not polished screen by screen; Cruze EV stays on `appearance: 'light'`.

**Note**: expo-blur is native, so existing dev clients must be rebuilt (`npm run ios` /
`npm run android`).

## Structure cleanup (2026-11-25, branch `feat/setup`)

Move/rename refactor so every feature has the same shape; behaviour unchanged.
Guide for new developers: `docs/HOW_THIS_APP_WORKS.md`.

- Home screen moved from `auth` to new `features/home` (`HomeScreen`); the fleet placeholder
  also lives there (`FleetHomeScreen`).
- `auth/routing.tsx`: `useBoot`, `useStartRoute`, `useRouteGuard` (out of `auth/hooks.tsx`).
- `useOnboarding` holds the onboarding logic; `OnboardingScreen` only renders.
- `BootErrorScreen` is shown only by the root layout (startup failure and first user-load
  failure); `StartRedirect` only redirects.
- `OfflineBanner` and `PermissionDialog` moved from `src/core` to `src/ui`; `core/network.ts`
  and `core/permissions.ts` are logic only. `SetupPermission` is in `setup/types.ts`.
- `npm start` opens in Expo Go; `npm run start:dev` for a development build.

**Deviations**

- `FleetHomeScreen` is in `home`, not `fleet`: `auth` imports `fleet` (driver load,
  `fleetLogout`), so a fleet screen importing `auth` for logout made a require cycle.
- `finishOnboarding` stays in `auth/hooks.tsx` (private to `useOnboarding`), not in
  `routing.tsx`, so `hooks.tsx` and `routing.tsx` don't import each other.

**Verified**: `tsc --noEmit`, `expo lint`, `jest` (37 suites, 224 tests, including new boot
error and onboarding tests); Android and iOS bundles build in Expo Go mode; onboarding and
Login render in Expo Go on the iOS simulator with no require-cycle warning.

## Phase 2b: First-run setup (in progress, branch `feat/setup`)

Scope: BLUEPRINT A5-A8. Flow after OTP for a first-time user: `/(setup)/profile` ->
`/(setup)/vehicle` (Skip) -> `/(setup)/permissions` -> home, with "Step n of 3" across setup.

**Built**

- `setup` feature: Profile Setup (`PUT /profile { first_name }`, name >= 2, terms checkbox with
  a full-row touch target), Vehicle Setup (wraps the shared wizard, Skip), one Permissions
  screen (Location + Notifications rows: Allow / Allowed / Open Settings; re-checks on return
  from Settings; Android GPS prompt after location; push token sent after notifications).
- `vehicles` feature: `getBrands`, `getModels`, `getCapacities`, `addVehicle` (calls return
  models; `toAddVehicleBody` sends numeric ids, upper-cased regNo and MAC ID, optional fields
  only when filled); shared `useVehicleWizard` + `VehicleForm` (brand -> model -> capacity +
  Custom 10-500 kWh sheet -> details) for Add / Edit Vehicle later.
- Fixes from screen-audit 2.5-2.8: MAC ID max 17; loading skeleton, error + Retry and empty
  states on every grid; one back button; custom capacity limits enforced in the sheet.
- auth: `registerPushToken` (`PUT /auth/fcm`), per-user `setup_done_for` flag respected by
  `resolveStartRoute`, `openLegal` exported for the setup Terms links.
- Brand schema: `regNoPlaceholder` (default `KA01AB1234`); amount label uses `brand.currency`.
- Tests: form rules, request mapper, name rule; render tests for profile submit, wizard brand
  -> model, empty brands, Skip. `tests/helpers/render.tsx` now includes the bottom-sheet
  provider like the root layout.

**Verified**: `tsc --noEmit`, `expo lint`, `jest` (34 suites, 213 tests). Not run on a device:
setup is behind login, which needs a staging test number (OPEN_QUESTIONS #10).

**Deviations**

- Location and Notification permission screens (A7, A8) are one screen (owner decision).
- `updateProfile` lives in `setup/api.ts` instead of a separate `profile` feature: one call
  today; move it when Edit Profile arrives.
- New copy not in screen-audit: permissions title/subtitle ("Allow access", ...), grid empty
  states ("No brands available", ...), the custom capacity sheet ("Battery capacity (kWh)",
  "Save", limits line), "Allow" / "Allowed" / "Open Settings" row actions.

**Left**

- A4 "returning user without location permission -> LocationPermission" is not wired; the
  permissions screen is only part of first-run setup.
- Device check of the whole setup flow (needs #10).

**Open questions**: #13 (push token type), #14 (does `PUT /profile` clear `isFirstLogin`).

## Phase 2: Client config and consumer auth (merged to `main` 2026-11-25; device check open)

Scope: `/client/info` with cache, route groups and guards, boot/splash (A1), onboarding (A2),
login (A3), OTP (A4), boot error screen (A9 style), logout.

**Built**

- Brand schema: `apiAppName` (default: `appName` without spaces), `phoneCountryCode`,
  `phonePlaceholder`.
- `client-config` feature: `GET /client/info` -> `ClientConfig` mapper, MMKV cache, brand
  fallbacks, `primeClientConfig` at boot (waits up to 8 s only when there is no cache, never
  blocks), runtime `AppLogo`.
- `auth` feature: api, mappers, zod schemas, OTP helpers, `OtpInput` (one hidden TextInput for
  iOS/Android autofill), hooks (`useMe`, `useRequestOtp`, `useVerifyOtp`, `useLogout`,
  `useBoot`), `resolveStartRoute`, screens (Onboarding, Login, Otp, BootError, StartRedirect,
  TempHome). Public surface in `src/features/auth/index.ts`.
- `fleet` feature skeleton: `fleetMeQuery` and mapper (used by the boot session check).
- Route groups in `src/app` (thin files):
  - `index.tsx` -> StartRedirect (Phase 1 placeholder home removed).
  - `(auth)`: onboarding, login, otp; a signed-in session is sent to `/`.
  - `(setup)`: consumer session only; `profile` placeholder with Log out.
  - `(app)`: consumer session only; `(tabs)` with Home (TempHome + Log out) and a Wallet stub.
  - `(fleet)`: fleet session only; ends the session if `features.fleet` is off; `fleet/index`
    placeholder with Log out.
  - Logged-out deep links into `(app)` (e.g. `cruzeev-dev://wallet`) land on `/` -> login.
- Root layout runs `useBoot` while the splash is held: legacy migration, session hydrate,
  client config, session check (25 s timeout). Expired session -> signed out -> login;
  network/5xx/timeout -> BootErrorScreen with Try Again (tokens kept).
- `/dev/ui` and `/dev/cookie-check` still work and still redirect to `/` in production.
- Fixes after review (2026-11-24):
  - Logout uses `GET /fleet/logout` for a fleet session (was always `POST /auth/logout`).
  - `clearUserDataOnSessionChange`: user queries are dropped on every session mode change, so
    a new login never routes on the previous user's cached `/auth/user-by-token`.
  - Route guards are one pure function (`guardRoute`, table-tested) used by `GuardedStack`.
  - `/otp` without a contact (bare deep link) redirects to login.
  - `brand.links` (terms, privacy, support) as build-time fallbacks; runtime link and logo
    URLs must be http(s).

- Restructure (2026-11-24, requested): features are `screens/ components/ api.ts hooks.ts
types.ts utils.ts index.ts` (mappers merged into api.ts; queries, boot and the old
  `core/bootstrap.ts` merged into hooks.ts as `restoreSession`; otp, routes and schemas merged
  into utils.ts). `src/core` sub-folders became flat files. All tests moved to `tests/`.
  AI-style doc comments removed. AGENTS.md "Folder layout" and "Code style" record the rules.

- UI refresh of splash, onboarding and auth (2026-11-24, requested): animated `SplashOverlay`
  takes over from the native splash and zooms away; `AmbientBackground` (two slow-drifting
  accent orbs) and `AuthScaffold` (floating footer, round back button) on onboarding, login,
  OTP and boot error; staggered `Reveal` entrances; Input, Button and OtpInput animate their
  state changes; pill primary buttons; radius 14/20; auth stack slides, group changes fade.
- Second pass (2026-11-24, requested "modern, no shadows"): fully flat. Dot-grid backdrop
  replaces the orbs, curtain splash with a slow-boot loader, `hero` type, large inputs, flat
  OTP cells, input focus ring removed, onboarding with step counter, orbit art and progress
  segments.

- Expo Go preview (2026-11-24, requested): `src/core/storage.ts` loads MMKV lazily and, in
  Expo Go, uses an in-memory cache persisted to AsyncStorage under `app.kv.*` (kept apart
  from the legacy keys the migration removes). `hydrateStorage()` runs first in
  `restoreSession`. Push notifications stay dev-build only. Firebase messaging and Razorpay
  (later phases) will need the same guard.

- Logout fix (2026-11-24): `signOutEverywhere` clears the session first, so the guard shows
  Login at once, then sends the server logout in the background with the token captured
  before clearing (`authToken` request option: sent as-is, 8 s timeout, never refreshes on
  401). Before, the UI waited on the server (up to 20 s, or 40 s when a 401 triggered a token
  refresh first) and could save refreshed tokens just before deleting them. `clearUserData`
  now cancels in-flight user queries before removing them.

- TanStack Query removed (2026-11-24, requested): `AuthProvider` (user, requestOtp,
  verifyOtp, logout), `FleetProvider` (driver, logout) and `ClientConfigProvider` (cached config,
  boot prime, background refresh) over plain axios. Each provider resets on a session mode
  change and drops responses from the previous session (generation counter). The Zustand
  token store stays underneath for the axios interceptor. `useRequest` / `useAction` in
  `src/core/request.ts` for screens. `useBoot` takes the context loaders. Removed:
  `@tanstack/react-query`, `src/core/query.ts`, focus/online refetch, query retries.
  Deviation: no shared cache; data reloads per screen visit and does not refetch on app focus
  or reconnect. Provider/hook render tests need `@testing-library/react-native` (not added).

**Verified**: `tsc --noEmit`, `expo lint`, `jest` (25 suites, 187 tests); cold boot to Login on
the Android emulator, `brand:check` all pass.
Not yet verified on a device against staging (needs a test number, see open questions).

**Deviations**

- Root layout now uses `useBoot` (was `bootstrap()` only) so the A1 session check and boot
  error screen run.
- The "Fleet Login" link on Login was hidden until `(auth)/fleet-login` existed. Superseded:
  built on `fix/setup-flow` (see below).
- `(app)/(tabs)` has only Home and Wallet for now; Home is a temporary signed-in screen.
- A stored fleet session with `features.fleet` off is signed out (it has no valid screens).
- OTP screen drops the logo in favour of a round back button; onboarding text is left-aligned
  (DESIGN.md: no centred paragraphs).

**Left in Phase 2**

- Real-device run of onboarding -> login -> OTP -> home against staging (OPEN_QUESTIONS #9
  Part B, #10).
- Decide the `/auth/app/verify` `appName` value (OPEN_QUESTIONS #11).
- Remove the temporary `/dev/cookie-check` route once #9 Part B passes.
- Route guards are unit-tested through `guardRoute`; rendering tests of the layouts need
  `@testing-library/react-native` (not added; ask before adding).
- Cruze EV values for `brand.links` (OPEN_QUESTIONS #12).

**Open questions still open**: #9 Part B (staging cookie), #10 (test OTP / number), #11
(`appName`), #12 (Cruze EV legal/support URLs). See `docs/OPEN_QUESTIONS.md`.

## Refactor: reference code style (2026-11-25, branch refactor/code-style)

Requested: adopt the Nexin EV (RN CLI) code style without its stack. Expo, expo-router,
MMKV, sonner-native, apiError/useAction/useRequest, log.ts and the domain mappers stay.

**Done**

- AGENTS.md rewritten first so every later commit follows it.
- Prettier `arrowParens: avoid`; ESLint `import/order` enforces the 7 import groups.
- src/ui -> src/shared/components (App* kit, one default-exported component per file, barrel),
  src/theme -> src/shared/theme, toast/haptics/keyboard -> src/shared/utils, new
  src/shared/utils/money.ts and src/shared/assets/images.ts.
- src/core/endpoints.ts holds every API path; REFRESH_PATH and FLEET_REFRESH_PATH removed.
- Every feature uses api/, hooks/ (one hook per file), types/, constants/, utils/, screens/,
  components/. API files export one object (`authApi`, `fleetApi`, ...) plus mappers.
- auth/session.ts split into utils/contact.ts and utils/authFlow.ts; openLegal in utils/legal.ts.
- HomeScreen logic moved to useHome; src/dev moved to features/dev.
- Providers follow one pattern (undefined default, useMemo value, throwing useX).
- Login, OTP resend, profile save and add-vehicle ignore a second tap while pending.

**Deviations**

- Import groups are 7, not 6: @/core and @/shared/utils are separated from relative imports
  by ESLint's group rules.
- Pure helpers in core, theme and utils may stay `function` declarations.
- FleetHomeScreen stays in home (auth -> fleet require cycle).

**Verified**: tsc, expo lint, jest (39 suites, 228 tests) after every commit; Android and iOS
bundles build in Expo Go mode; Login renders on the iOS simulator.

## Fix: setup resume, fleet login, back button (2026-11-25, branch `fix/setup-flow`)

Requested after a review of every flow. One commit per part; not pushed.

**Done**

- `AppBackButton` (shared kit): one back button for AuthScaffold, SetupLayout, AppHeader and
  AppLargeTitleScroll. `hardwareBack` makes Android's back button run the same handler while
  the screen is focused; SetupLayout turns it on, so back in the vehicle wizard goes to the
  previous step instead of leaving the app.
- Checked against the old app (tests added): `API_URL` is `${apiHost}/v1` for every APP_ENV
  (development and staging `https://testapi.evechos.com/v1`, production
  `https://api.nexinev.com/v1`); fleet logout is `GET /fleet/logout`; `/client/info` sends
  `details`, `login`, `logo` and `clientDetails` (the old app added `clientDetails` as a param
  on top of the three in its endpoint string). No app code changed.
- Login driven by `/client/info`: `userLoginType` is lowercased ('Email' and 'email' both
  work). Email: email field only, no switch link. Phone: "Use email instead". "Fleet Login"
  shows on the right of the same row only when `features.fleet` is on.
- Fleet login (BLUEPRINT F1, F2), pulled forward from Phase 8:
  - Fleet Login: Fleet ID + mobile -> `POST /fleet/login { fleetId, contact }` ->
    `data.driverId`, toast, Fleet OTP.
  - Fleet OTP: 4 digits -> `POST /fleet/verify-otp { otp }`, tokens saved as a fleet session,
    the guard opens fleet home and `/` loads the driver. Resend:
    `POST /fleet/resend-otp { driverId }`, 30 s cooldown.
  - Routes in `(auth)/(fleet-auth)`, guarded: they open only when signed out and the fleet
    flag is on; otherwise they redirect to `/`.
  - The consumer and fleet OTP screens share `useOtpCode` (code entry, verify, resend) and
    `OtpView` (layout). `TermsLine` is shared by both login screens.
- Setup resume: `setup_progress` (KV) maps user id -> `profile | vehicle | permissions | done`.
  - Profile saved -> `vehicle`. Vehicle added or skipped -> `permissions`, so the vehicle step
    never shows again and no second vehicle can be added. Continue on Permissions -> `done`.
  - `/` resumes at the saved step. Reopened on Permissions: location and notifications both on
    -> `done`, Home; either off -> Permissions again.
  - A saved step wins over the server's `isFirstLogin` (OPEN_QUESTIONS #14). The old
    `setup_done_for` key is still read, so existing installs don't redo setup.
  - Guards: `(app)` opens only when setup is done; `(setup)` opens only the current step.

**Deviations**

- Fleet phone validation reuses the brand phone rules and messages ("Enter a valid mobile
  number"), not the old fleet copy "Enter a valid 10-digit mobile number" (the length is a
  brand value).
- Fleet OTP timer says "Resend in {n}s" like the consumer OTP (screen-audit 7.2: the old
  "Code expires in" was the resend cooldown). The Fleet ID chip is hidden when the param is
  missing instead of showing a fake "FLT-001".
- The fleet badge says "Fleet Operator" as in the old app, although the profile calls the
  user a driver (screen-audit 7.1).
- Every back button now reads "Back" to screen readers (the OTP one said "Go back").
- Tests that open `(app)` directly now wait for `/`: the guard needs the user, which boot
  loads before the stack renders in the app.

**Verified**: tsc, expo lint, jest after every commit (46 suites, 297 tests). Not run on a
device or simulator.

**Left**

- Device check on the iOS simulator and an Android emulator: onboarding -> login -> OTP ->
  setup (including a restart on each step and Android back in the wizard) -> home -> logout,
  and the fleet login flow with the flag on (needs a fleet test account).
- Fleet home is still a placeholder (rest of Phase 8).

## Phase 3a: Tab bar and Map home (branch `feat/tabs-map`, 2026-11-25)

**Done**

- Tab bar (B0): Map, Stations, Scan, Wallet, Profile, with labels and screen-reader names. Scan
  is a raised round button that pushes `/scan`, so the camera never mounts in the tab bar. The
  bar hides when the keyboard is open. Tabs live in `MainTabs` (home feature); the route file
  only renders it.
- `/home` is the Map. The old Home content (signed-in card, dev tools, log out) moved to the
  new Profile tab (`src/features/profile`). Stations, Scan and Station Details are placeholders.
- New `src/features/stations`:
  - `stationsApi.getLocations(filters)` (`GET /station/locations`) and
    `getNearby(center, filters, 5)` (`GET /station`). Both return models: money in paise,
    missing numbers as `null`, rows without coordinates dropped.
  - Pins are clustered with supercluster. The index is rebuilt only when the pins change, and
    clusters are recomputed 250 ms after the map stops moving. Tapping a cluster zooms into it.
  - Custom markers stop `tracksViewChanges` 500 ms after they paint (and again after a colour
    or selected change).
  - Pin colours follow the brand's connector colours by station status.
  - Pin tap highlights the pin. If the station is in the nearby list, the carousel scrolls to
    its card; otherwise a single peek card shows. Card or peek tap opens Station Details.
    Swiping the carousel highlights the matching pin and pans the map to it.
  - Location is never asked for on open: the map starts at `brand.defaultRegion` and silently
    moves to the user only if permission is already on. The my-location button asks; a denial
    shows the existing "Location Access Required" dialog with Open Settings.
  - Filters sheet (min power, Public/Private, connectors) with an active count on the filter
    button. Nothing is filtered by default.
  - States: skeleton cards while loading; error toast (at most once per 3 s) plus a Retry card;
    empty card with "Clear filters" or "View all stations"; offline uses the global banner.
- Google Maps keys go through the `react-native-maps` config plugin from env only. Without
  `GOOGLE_MAPS_IOS_KEY` iOS uses Apple Maps (no custom style). README explains the dev build.
- Tests: mappers, status, availability, filters, geo and clustering; station paths in
  `endpoint-urls`; a map flow test with react-native-maps mocked in `jest.setup.ts`.

- Crash fix: an Android dev build made before react-native-maps was added crashed with
  "RNMapsAirModule could not be found". `src/core/maps.ts` now checks the native module and,
  on Android, the Google Maps key; the map component loads only when both are there, otherwise
  a notice shows and the station cards still work. Fix for the device itself: rebuild the dev
  build (`npx expo prebuild --clean` + `npx expo run:android`).
- 2027 refresh: floating glass tab bar (`FloatingTabBar`, `AppGlass`), one glass capsule for
  search + filters, glass my-location button, larger station cards with a stats strip, map
  padded around the overlays, no shadows (DESIGN.md updated). The map centres on the user only
  after `onMapReady`, and only a user swipe selects a card.
- Checked on the iOS simulator (Apple Maps, liquid glass) and the Android emulator (no key, so
  the notice shows).

**Deviations**

- Min power uses preset chips instead of a slider (OPEN_QUESTIONS #16).
- All stations load at once; the API has no bounds yet (OPEN_QUESTIONS #15).
- Search pill and "View all stations" open the Stations tab placeholder; the active-charging
  button waits for the charging phase.
- The my-location denial reuses the shared permission dialog instead of new copy.

**Verified**: tsc, expo lint, jest (49 suites, 330 tests); iOS simulator and Android emulator.
The Android map itself still needs `GOOGLE_MAPS_ANDROID_KEY`.

**Left**

- Device check on Android and the iOS simulator: marker performance with many pins, carousel
  and pin sync, my-location allow/deny, filters.
- Stations list (B2) and Station Details (B3).

## Phase 3b: Station Details (branch `feat/station-details`, 2026-11-25)

**Done**

- `GET /station/:id`, `GET /station/favourites/all?page=1&limit=100` and
  `POST /station/favourites/:id { isFavourite }` in `stationsApi`, mapped to models (paise,
  plain connector states instead of raw OCPP codes, nulls for missing numbers).
- Screen (`StationDetailsScreen`, route `station/[stationId]`): hero with glass back / share /
  heart, status, name, address, stats (distance and drive only with location), amenities,
  chargers with free ones first, connector rows, sticky Get Directions + Call.
- Connector tap: Available or Preparing opens `/charging-summary` (placeholder until the
  charging phase) with stationId, chargerId and connectorId; others toast
  "Connector is currently {status}".
- Directions: iOS asks Apple Maps or Google Maps, Android opens Google Maps, both fall back to
  the web link.
- States: skeleton, error with Retry, empty chargers, pull to refresh.
- Tests: mappers, connector rules, share text, maps URLs, endpoint paths, a screen flow test.

**Old-app bugs fixed**

- The heart always sent `isFavourite: false`; it now sends the new state, flips at once and
  rolls back with a toast if the server refuses.
- Share text used another brand's links (`lekha://`, lekha.com); it now uses this build's
  scheme (`expo-linking`) and `brand.deepLinkDomains[0]`.
- Call is hidden without a phone number; a charger without a tariff no longer crashes the
  mapper; the hard-coded rating, reviews, network and hours are gone.
- Header buttons have screen-reader labels and 44 pt targets.

**Verified**: tsc, expo lint, jest (51 suites, 354 tests); Android emulator with the real
staging station (layout, amenities, busy-connector toast). Not checked on iOS yet.

**Left**

- Charging Summary (Phase 4) behind the connector tap; Stations list (B2) still a placeholder.

### Station Details redesign (2026-11-26, branch `feat/station-details`)

**Done**

- Hero (40% of the screen, fixed): a paging photo slider (expo-image, memory-disk cache) with
  a "1/4" pill when there are several photos; broken URLs are skipped. With no usable photo, a
  brand-coloured station scene (`StationScene`: two chargers, cables, two cars) fills the hero.
  Status pill shows the station status exactly as the API sends it, then name, address and
  stats (distance, drive, kW, price per kWh).
- Header: glass back / share / heart float over the hero (light glass so they stay visible on
  dark photos); past the hero a solid bar with the station name fades in.
- Connector statuses: one mapper (`toConnectorStatus`) with the CruzeEV labels for every OCPP
  code, colours from `brand.connectorStatusColors` (theme `status.connector[state]`, main +
  tint). Offline codes use the old app's fallback ("Unavailable", red).
- Chargers grouped: "Charger 1 · DC · 60 kW" with "1/2 free", connectors always in a
  sideways swipe row (one connector fills the width), compact cards with the status gradient,
  battery % and time to full while charging.
- About card: address, 3 amenities + "+N", "View all details" opens a 60%/90% sheet with
  Copy address, help line (only with a phone), access, connector types and all amenities with
  icons. Rows without data are hidden.
- Floating bottom bar: dark "Get Directions · ETA" plus Call only with a phone number.
- Type: new `title3` (20) for section headings; labels and values at 14 bold; tighter gaps.
- Sheets fix (also the map Filters and Maps chooser): `dismiss()` on a never-opened
  BottomSheetModal fires `onDismiss`, which closed sheets as they opened. `AppSheet` and
  `StationInfoSheet` now only dismiss and report back after they were presented.
- Dev build hides the tools gear (`expo-dev-client` `toolsButton: false`); expo-clipboard
  added.

**Verified**: tsc, expo lint, jest (51 suites, 369 tests); iOS simulator and Android
emulator (hero variants, scrolled header, sheet open/close/reopen, Filters sheet, statuses).

**Notes**

- The repeated Reanimated "Dependencies should only be used on the web" warning comes from
  `@gorhom/bottom-sheet`, not app code.
- iOS drive time needs a simulator location near the station (more than 300 km shows none).

**Left**

- App-wide pass with the compact type sizes (plan proposed, waiting for approval).
- Charging Summary (Phase 4); Stations list (B2).

## Phase 3c: Stations tab (branch `feat/stations-list`, 2026-11-26)

**Done**

- Stations tab (B2): large "Stations" title, a search field ("Search stations...", clear button)
  and the nearest stations, 10 a page (`GET /station`, `stationsApi.searchStations`).
- Search runs 500 ms after typing stops (`useDebouncedValue`); answers for an older search are
  dropped. Infinite scroll at 40% from the end, pull to refresh, the list drag closes the
  keyboard.
- `StationListCard`: the map card at list size: white availability and kW pills with a heart,
  the name, then distance · drive · ₹/kWh beside a dark Go pill (opens directions). Header has
  a brand wash, subtitle and the map's glass search capsule. Previously: name, address, heart, then
  "2/4 Free" or red "Unavailable", kW, price per kWh and distance. The tint follows the pill.
- Hearts flip at once, toast "Added to favourites" / "Removed from favourites", roll back on
  error, and re-sync from the server every time the tab is focused.
- States: 3 skeleton cards; "Location is off" + Enable location; "Couldn't load stations" +
  Retry; "No stations found" + Clear Search; "No stations available"; a footer skeleton while
  loading more. If location is allowed but has no fix, the list uses the brand's default region.
- The map's search pill opens the tab with the field focused; "View all stations" opens it plain.
- Tests: availability label rules, paging merge, a screen flow test (debounce, paging, every
  state, heart rollback, card tap, focus param) and the map search pill.

**Deviations**

- 10 per page instead of the old app's 5 (OPEN_QUESTIONS #17).
- No profile button in the header (it duplicated the Profile tab) and no filters yet.

**Verified**: tsc, expo lint, jest (53 suites, 386 tests); Android emulator with staging
(list, search with no results, Clear Search, map search pill focus).

## Phase 4a: Wallet (branch `feat/stations-list`, 2026-11-26)

**Done**

- Wallet tab (D1): title, a dark balance card with an animated wallet (`WalletArt`: card
  sliding out, coins bobbing), the balance counting up to its value, an eye to hide it and Add
  Money; "Transactions" with See All and the latest 10 on one card. Quiet reload on focus (no
  skeleton flash), pull to refresh, skeleton / empty / error + Retry.
- Wallet History (D2, `/(app)/wallet/history`): All / Credit / Debit, sticky month headers,
  10 a page with infinite scroll; pull to refresh keeps the list on screen.
- Add Money (D3, `/(app)/wallet/add?amount=`): a large amount field, the brand's quick amounts
  (`brand.quickTopUpRupees`) and the minimum (`brand.minTopUpRupees`) shown up front, coupons
  as tickets (only ACTIVE, only with `features.coupons`), Price Breakdown with cashback.
  Create order → Razorpay → verify → refresh the user. Result sheets with a drawn mark
  (`ResultArt`): success (credits, order id), failure with Try Again on the same order, and
  "Payment Not Confirmed" with no retry when verification fails after paying.
- `src/core/payments.ts` wraps react-native-razorpay: loads it only when a payment starts and
  reports `unavailable` on builds without the native module (toast, no crash).
- `AppFade` moved to the shared kit (used by Stations, the station hero and Wallet).
- Tests: wallet endpoint paths, mappers, amount and coupon rules, transaction display, and
  flows for the three screens (balance, hide, retry, history filter paging, minimum, quick
  amount, success, failure → retry, unverified, missing native module).

**Deviations**

- Credit / Debit filtering is client-side over paged data (OPEN_QUESTIONS #18).
- react-native-razorpay was added: rebuild the dev build (`npx expo run:ios` /
  `npx expo run:android`) before testing a real payment.

**Verified**: tsc, expo lint, jest (55 suites, 411 tests); Android emulator (Wallet tab,
Add Money with quick amounts). A real payment was not run.

## Phase 7a + 7b: Profile tab and Edit Profile (branch `feat/profile`, 2026-11-26)

Stacked on `feat/stations-list` (PR #6, itself stacked on #5).

**Done**

- Profile tab (E1), in the Wallet tab's style: brand wash, "Account" title with the user ID, a
  bell (no badge: the API sends no unread count, OPEN_QUESTIONS #22), and the account card
  (initials, name, email or "No email provided", phone, edit). Counts from `GET /profile`
  (`data.stats`): skeletons while loading, friendly zero ("No vehicles yet") and singular /
  plural ("1 vehicle"). Coming back to the tab refreshes them quietly behind what is shown;
  pull to refresh; an error strip with Retry when they can't load.
- Rows for screens not built yet (My Vehicles, Charging History, Favourite Spots,
  Notifications) open a "Coming soon" screen at their final route
  (`/(app)/vehicles`, `/(app)/charging/history`, `/(app)/favorites`, `/(app)/notifications`).
- Help & Support opens the support URL in the in-app browser, hidden when there is none.
  Log out keeps its confirm. Delete Account is a separate red row (see Deviations).
- Version line "{brandName} v{version} ({build})" from expo-application, with the config
  version as a fallback on dev builds made before the module was added.
- Edit Profile (E2, `/(app)/profile/edit`): first and last name kept apart (fixes the
  duplicated surname), email optional, phone with the brand's country code as a fixed prefix,
  GSTIN validated (15-character format) and uppercased. Inline errors on blur. Save stays off
  until something changed and everything is valid. A new phone number needs OTP first: a
  4-digit sheet that focuses on open, verifies on the last digit (paste and SMS autofill come
  from the shared OtpInput), resends after 30 s, and says so on a wrong or expired code.
  `PUT /profile` sends only changed fields; on success the user is reloaded (Profile shows
  the new name at once), a toast, then back. Server field errors go under their field; other
  errors show with Retry above Save. Leaving with edits (back button, Android back, swipe)
  asks "Discard changes?".
- An account that signed up by email has no phone: phone is optional for it (required only
  when the account already has one, so it can't be cleared).
- `AppBackButton` takes a `fallbackHref`; `OtpInput` is exported from auth.
- Tests: validation (email, phone, GSTIN), changed fields, counts, the deletion path, the
  error mapper, the stats mapper and endpoints; flows through the real router (loaded,
  loading, error + Retry, bell, Delete Account with the brand's URL, edit → OTP → save →
  Profile shows the new name, wrong code, server field error, GSTIN, email-only account,
  discard); Delete Account per brand (own URL; no URL → support, never cruzeev.in).

**Deviations**

- Delete Account: no in-app deletion yet (OPEN_QUESTIONS #19). It opens the brand's own page
  after a confirm, or "Contact support" when the brand has none. `brand.deleteAccountUrl` is
  now optional so no brand inherits another's page.
- Email changes save without OTP until `/profile/send-otp` is tested with an email
  (OPEN_QUESTIONS #20). The `PUT /profile` error shape is unconfirmed (#21).
- "Error with Retry" on save is an inline strip above Save, not a toast action: adding an
  action to the toast helper was left out because that file has uncommitted local edits.
- expo-application was added: rebuild the dev build to show the native version and build.

**Verified**: tsc, expo lint, jest (58 suites, 445 tests); iOS simulator (Profile loaded,
zero counts); Android emulator (Profile, Delete Account confirm, Edit Profile validation,
Discard on Android back). Not seen on a device: the Profile error strip (needs `/profile` to
fail while boot succeeds; covered by a flow test) and the OTP sheet (needs a test contact so no
code goes to a real person).

## Phase 4: My Vehicles, Add Vehicle, Edit Vehicle (branch `feat/vehicles`, 2026-11-27)

**Done**

- My Vehicles (E3, `/(app)/vehicles`), in the Profile screens' style: brand wash, back, title
  and count. The primary vehicle first, then newest. Each card: duotone car tile, "{brand}
  {model}", the plate once, Primary / battery / range chips, and an auto-charge switch that
  needs a MAC ID (disabled with "Add a MAC ID to use auto-charge" otherwise, decided with the
  client). Tapping a card opens Edit; ⋯ opens Edit / Make primary / Delete (no swipe-only
  actions). Auto-charge and Make primary are optimistic with rollback; only one vehicle is
  primary. Delete asks first and warns about the primary or only vehicle, then reloads.
  Add Vehicle pinned at the bottom. Skeletons, empty, error + Retry, pull to refresh, quiet
  refresh on focus.
- Add Vehicle (E4, `/(app)/vehicles/add`): the setup wizard without Skip, with "Step n of 4",
  back stepping through the wizard (Android back too), success → toast and back. The details
  step subtitle no longer claims the reg no is only for auto-charge.
- Edit Vehicle (E5, `/(app)/vehicles/[vehicleId]/edit`): a form instead of the wizard. Loads
  by id (from the list, OPEN_QUESTIONS #25), a vehicle card with "Change" that runs the
  wizard's brand / model / battery pickers (`useVehicleWizard({ onPicked })`) and comes back,
  reg no / MAC ID / max amount in place. Save only after a change; `PUT /vehicle/:id`; asks
  before leaving with edits; "Couldn't find this vehicle" for a stale id.
- Tests: vehicle mapper (capacity as a number or `{ capacity }`), sort / primary / MAC rules,
  edit draft and change detection, endpoints; flows for the list (order, chips, auto-charge
  with rollback, Make primary with rollback, delete with the primary warning, empty, error,
  open Edit), Add (wizard → add → back) and Edit (save, Change pickers, unknown id).

**Open**: clearing MAC ID / max amount on edit (#23), primary after delete (#24), a
single-vehicle endpoint (#25), what auto-charge does (#26).

**Verified**: tsc, expo lint, jest (60 suites, 463 tests); Android emulator against the dev
backend (My Vehicles empty state, Add Vehicle step 1 with the live brand list). Cards, the
actions sheet and Edit were not seen on a device: the test account has no vehicles and none
was added, to avoid writing to the shared dev data.

## Phase 7c: Charging History and Invoice (branch `feat/vehicles`, 2026-11-27)

**Done**

- Charging History (E6, `/(app)/charging/history`): All / Completed / Active tabs with counts
  (the shared segmented control), newest first under month labels. Cards in the Stations card
  style: station and address with the cost, tokens for energy, time, connector and power, and a
  footer with the glowing status and the date. Every card opens its invoice (completed and
  active, as asked). Skeletons, empty (per tab), error + Retry, pull to refresh, quiet refresh on
  focus.
- Invoice (C5, `/(app)/invoice/[id]`): a receipt card (status, station, date, total paid,
  session id) then Session, Location and Billing cards; lines without data are hidden. Billing
  follows the old maths: energy charge = `amount`, price per unit = amount / kWh, `gst` split
  equally into SGST and CGST (each at half of `calcTaxPercent`), total = `price`. Error state with
  Retry instead of the old auto back. An active session shows a note instead of Download.
- Download Invoice: `GET /invoice/:id` (PDF) with the signed-in token and client token, saved
  into the app's documents, then the share sheet (Save to Files / Downloads, Drive, mail…).
  expo-file-system and expo-sharing added; sharing is loaded on demand so an older dev build
  shows "Update the app to download invoices" instead of crashing.
- `AppPageHeader` (back, eyebrow, title, caption on the wash) moved to the shared kit; vehicles
  and history use it.
- Tests: session and invoice mappers (including the billing maths), status codes, duration /
  energy / tax formatting, sort / filter / month groups, file names; flows for the list (order,
  tokens, cost, status, tabs, open invoice, empty, error) and the invoice (receipt, SGST / CGST,
  download → share, failed download, active note, error + Retry).

**Open**: status codes (#27), `charginDuration` units (#28).

**Verified**: tsc, expo lint, jest (62 suites, 478 tests); Android emulator: the live history
call (empty for the test account), and the list and invoice with local sample data (reverted).
The PDF download needs a real completed session and a dev build rebuilt for expo-sharing.

## Phase 7d: Favourite Spots (branch `feat/vehicles`, 2026-11-27)

**Done**

- Favourite Spots (E7, `/(app)/favorites`): the brand wash, `AppPageHeader` with the count, the
  white `AppSearchBar` (debounced, sent to the server as `search`), and saved stations from
  `GET /station/favourites/all?page&limit=10`, a page at a time with infinite scroll. Each card:
  a pin tile, name and address, a filled red heart that removes it (optimistic, rolled back if
  the server refuses; `POST /station/favourites/:id { isFavourite: false }`), a dark Directions
  pill when the station has a location, and a tap to Station Details.
- A station hearted anywhere (Stations tab, map card, Station Details) appears with a filled
  heart: the screen reloads its first page every time it comes back into focus.
- Empty: "No favourites yet" with Find stations (to the Map tab); search with no match: "No
  favourites found" with Clear Search; error + Retry; pull to refresh.
- Tests: the favourite mapper (station inside each favourite, place, location) and flows (list
  with filled hearts, directions only with a location, open details, a newly hearted station
  after refocus, remove with rollback, server search, paging, empty, error).

**Verified**: tsc, expo lint, jest (63 suites, 485 tests); Android emulator against the dev
backend: hearted Demo Charging Station on the Stations tab, it appeared in Favourite Spots with a
filled heart and Directions, then removed it with the heart (dev data left as it was).

## Phase 7e: Notifications (branch `feat/vehicles`, 2026-11-27)

**Done**

- Notifications (E8, `/(app)/notifications`): the brand wash, `AppPageHeader` with the unread
  count ("2 unread" / "You're all caught up"), and category pills that scroll sideways (All,
  Offers, New Station, Maintenance, Customer Support, Information), each with its count.
- `GET /notification?page=` a page at a time with infinite scroll and pull to refresh, grouped
  by day (Today, Yesterday, then the date). Each card: a tile in its category's colour (offers
  green, maintenance amber, new station and support in the accent, information grey), the
  category and a relative time ("5 min ago"), the title and the message, 2 lines.
- Fixes from the audit: unread cards are tinted with a glowing dot and a bold title; tapping
  one opens the full message and marks it read (on the device only, #29); a category with
  nothing in the loaded pages keeps fetching until something shows up.
- Unknown `type` values show as Information; a blank title falls back to the category.
- Empty: "No Notifications" (audit copy); an empty category offers Show all; error + Retry.
- Tests: `toKind`, the mapper, filters, day groups, relative times, and flows (pills, unread
  count, open marks read, empty category, empty, error + Retry, paging, auto-fetch).

**Open**: mark as read, type filter and unread count on the server (#29).

## Phase 6a: Charging Summary (branch `feat/charging-summary`, 2026-11-27)

**Done**

- Charging Summary (C2, `/(app)/charging-summary`), opened from a free connector in Station
  Details. New `charging` feature: `chargingApi.getCharger` (`GET /station/charger/:id?connectorId`)
  with `toChargerSummary`, `useChargingSummary`, `useChargeInput`, `useChargingVehicle`.
- Cards: the charger (station, charger and connector, DC / kW / plug / rate pills, live
  connector status and what to do next), the vehicle (primary first, a picker sheet, or Add a
  vehicle), how much (Amount / kWh / Battery tabs, Battery on DC only, quick picks from the
  brand's `quickChargeRupees` and `quickChargeKwh`, battery targets 50 / 60 / 80 / 100 %), and
  the estimate (battery gain, kWh, total to pay, breakdown with CGST / SGST or one GST line by
  `brand.taxModel`). Start and the wallet balance are pinned at the bottom.
- `utils/pricing.ts`: the old app's maths kept exactly, in paise, numbers never parsed back
  from formatted strings. Fixes: no made-up battery gain without a vehicle, the slider reaches
  100 % (the old 100 % chip couldn't), Start disabled at zero and for a busy connector.
- Too little balance: the Insufficient Balance sheet (balance, cost, amount needed) with a
  top-up rounded up to whole rupees and never under the brand's minimum, to Add Money with the
  amount filled in. The balance reloads every time the screen comes into view.
- States: skeleton, "Couldn't load charger" + Retry, an incomplete link (no ids) with Find a
  station instead of the old crash.
- Shared kit: `AppChip` (Notifications filters now use it), `AppQuickPicks` (moved from Add
  Money's `AmountChips`, now used by both screens), `AppRangeSlider` (two thumbs on
  gesture-handler, no new dependency).
- Fix: Station Details sent the charger's display id; the charger endpoint needs its database
  id (#30).
- Tests: pricing (all three tabs, junk input, tax split, top-up, slider snapping), the mapper,
  and flows (charger and vehicle, quick amount with breakdown, kWh and Battery tabs, slider
  accessibility, AC without Battery, switching vehicle, no vehicle, insufficient balance to Add
  Money, start not wired yet, busy connector, error + Retry, incomplete link).

- Redesigned to the client's "Charge setup" reference (titled "Charger Details"): a white charger card with a spec strip,
  a − / + stepper (₹50 / 1 kWh steps) with the estimate under
  it, "You'll get" tiles (kWh, battery gain or start → end on the Battery % tab, ~minutes at the charger's
  power), Help (the
  brand's support link, hidden without one) and Add money in the footer.

- Minimum charge: `brand.minChargeRupees` (default ₹100). Under it the field shows "Minimum
  amount is ₹100" in red and Pay & start stays off; + from empty jumps to the minimum and −
  never steps under it. The amount field now sizes to its digits (a TextInput kept its first
  width, so typed digits scrolled out of sight).

- Map: the nearby carousel is replaced by a draggable sheet listing nearby stations (Stations
  tab cards with hearts and Directions); a picked pin floats its card above the collapsed sheet.
  Favourites moved into `useFavouriteToggle`, shared by the Map and the Stations tab.

**Deviations**: Start doesn't start a session yet (#31); that, the socket, the Preparing sheet
and Active Charging are phase 6b.

**Verified**: tsc, expo lint, jest (68 suites, 530 tests); Android emulator against the dev
backend: Demo Charging Station → Connector 1 → the real charger (DC 60 kW CCS2, ₹18.99/kWh),
₹500 → ₹423.73 + ₹38.13 + ₹38.14, Battery 25 → 80 % on the primary vehicle, both slider thumbs
dragged, the Insufficient Balance sheet and Add Money prefilled. Not yet seen on iOS.

## Phase 6b: QR Scanner (C1) (branch `feat/qr-scanner`, 2026-11-30)

- `/scan` opens `QrScannerScreen`: full-screen `CameraView` (QR only), a dimmed scan frame
  with four static accent corners, Close, the "QR Scanner" title, a torch toggle and the hint
  "Align QR code within the frame". The controls float on `AppGlass`, so they read in light and
  dark mode.
- Camera permission (`useCameraAccess`, on `src/core/permissions.ts`): "Allow Camera" first,
  "Open Settings" when blocked (with the iOS settings path), "Not now" leaves. It checks again
  when the app returns from Settings. Copy from screen-audit 4.11 with the runtime brand name.
- `parseChargerQr` (`charging/utils/qr.ts`) is the only place the QR format lives (#30).
  Connectors with more than one digit work (the old app took the last character); anything else
  shows "Not a charger QR code" with Scan again.
- A valid code: success haptic, then `replace` to Charging Summary with `from=scan`. Only the
  first read counts. The torch turns off on blur, Close, a scan or the app going to background;
  the camera pauses while the screen is covered.
- Charging Summary: a 404, or a charger that lists its connectors without the asked one, now
  shows "Charger not found" (it used to fall back to the first connector). After a scan its
  error states offer Scan again; from a station, Find a station.
- Removed the unused `PLACEHOLDER_COPY` from the home feature.

**Deviations**: no animated laser line (static corners); no manual "Enter charger ID" yet
(waits on #30).

**Open questions**: #30 (charger id in the QR, connector parameter, real QR samples).

**Verified**: tsc, expo lint, jest (72 suites, 580 tests). Not yet on a device.

## Phase 6b: charging session (branch `feat/charging-session`, 2026-11-30)

- Socket.IO client (`src/core/socket.ts`, `SocketProvider`): token on every (re)connect,
  endless retries, reconnect when the network is back, rooms joined again after a reconnect,
  disconnect on logout. Event names, status codes and timeouts in `protocol.constants.ts`.
  Development builds log every event, start/stop/session/running response as `[charging]`.
- Start (development builds only): POST /ocpp/start with the old app's body, the Preparing
  sheet (real progress, 90 s timeout, Try again / Keep waiting), then Active Charging. The
  chosen limit and connector are saved per session (pruned after 24 h).
- Active Charging (C3): radial bar dial with the charging percentage, compact cards with the
  old app's values, live updates on meterValue with a 15 s poll fallback, keep-awake, Stop with
  confirm, a 60 s stop fallback, the charger stopping on its own. Fills the screen, no scroll.
- "Charging in progress" card above the tab bar and on other screens; finished sessions are
  checked and dropped.
- Also: Station Details charger id copy, connector status fixes, invoice PDF download through
  the API client, GST lines that follow the brand tax model, location-first Map with a smoother
  nearby sheet, pull to refresh on Station Details and Charger Details.

**Open questions**: #27, #30, #34-#39 (socket payloads, start/stop contract, session fields,
running list shape, battery 0).

**Verified**: tsc, expo lint, jest (682 tests); Active Charging, the resume card and the Map on
the iOS simulator with a live session. Not yet: the full simulator checklist.

## Phase 6b: Session Summary and Auto Charge (branch `feat/session-summary`, 2026-12-01)

- Removed `expo-dev-client`: the `development` EAS profile is now a plain debug build
  (`assembleDebug`, iOS `Debug`) that loads from Metro. Expo Go still can't run the app.
- Charging Session Summary (C4), `/charging/[sessionId]/summary`: "Charging Complete", station ·
  charger (AC/DC), Total Paid (`price`, else the computed amount), Duration
  (`updatedAt − startDate`), Energy Used, Battery start → end (DC only, both readings real),
  Connector (the Support row was removed on 2026-12-04), Go Back and Download Receipt (the
  invoice PDF through history's `useInvoiceDownload`).
- Fixes from screen-audit 4.9: a failed load shows Retry instead of "₹0.00"; back, Android back
  and Go Back all go home (swipe back is off), so the pre-charge screen can't start the charge
  again; a session still running shows "Still charging" with View live session.
- Active Charging: stopping it yourself opens the summary once the server has the final
  numbers; a charger that stops on its own stays with Done, which opens the summary.
- Auto Charge (C6), as in the old app: "Add Vehicle Auto Charge" on Active Charging when the
  session has a MAC and no vehicle; the Select Vehicle sheet (loads on open) links the MAC to
  the picked vehicle; "Add New Vehicle" opens Auto Charge Vehicle (`/auto-charge?macId=`) with
  Brand and Model dropdowns (searchable sheets), MAC ID, Registration Number (filled in from an
  owned vehicle of that model) and Max Amount.
- Fixes from screen-audit 4.7/4.8: validation errors show; the MAC field is editable; the
  vehicle list is fresh; API errors are shown; no request without a matching vehicle.

**Deviations**: Download Receipt sits under Go Back (the audit flagged the old order). The
registration placeholder comes from `brand.regNoPlaceholder`, not a hard-coded plate.

**Open questions**: #40 (auto charge PUT or POST, body, when to offer it).

**Verified**: tsc, expo lint, jest (81 suites, 705 tests). Not yet on a device or simulator.

## Smoothness, light default and release crash (branch `feat/smooth-ui`, 2026-12-01)

- Entrance animations 300 ms with a 40 ms stagger capped at five steps; long lists animate
  only their first six rows, never rows mounted while scrolling.
- Stack and tabs use `freezeOnBlur`; Android pushes use one native slide; tabs cross-fade.
- Tab bar highlight slides on the UI thread (`motion.tabSpring`).
- Station Details opens with the tapped card's data, starts its request on the press and
  keeps viewed stations in memory (`stations/utils/stationCache.ts`, OPEN_QUESTIONS #41).
- Cruze EV is light by default (`brand.appearance: 'light'`); System and Dark stay in
  Profile. The `expo-status-bar` plugin sets dark icons natively from the first frame, and a
  light-first brand keeps the light splash in dark mode.
- Release builds crashed on launch: R8 (on by default in SDK 58) removed WorkManager's Room
  database. Keep rules are added through `expo-build-properties`.

**Verified**: tsc, expo lint, jest (708 tests); a local release APK on the Android emulator
(launch, Map, Stations, Station Details, status bar). Not yet on the Redmi Note 12 5G.

## No Internet screen and update prompt (branch `feat/offline-update`, 2026-12-01)

- No Internet (A9) is a full-screen cover over the app, not a navigator swap: screens underneath
  stay mounted (a live session, a form) and it leaves on its own when the connection is back.
  Wi-Fi without internet counts as offline (`isInternetReachable`, checked against our own API,
  no third-party URL). A 3 s grace stops flashes; it checks every 5 s while offline, paused in
  the background. Try Again shows "Still offline — check your settings" on failure. Android
  back is swallowed while it shows. Replaces `AppOfflineBanner`.
- Update Available (screen-audit 8.3) from the stores via `expo-in-app-updates`: Google Play's
  in-app updates on Android, the App Store lookup on iOS. Checked on launch and when the app
  returns (at most hourly); Later hides it for the run; Play priority 4+ forces it (no Later).
  It waits while a session, Charging Summary or Add Money is open. Skipped in Expo Go.

**Deviations**: the user chose store checks over a backend `minAppVersion` (no such field in
`/client/info` today), so forcing an update is done from the Play Console.

**Open questions**: #42 (App Store id, forced updates).

**Verified**: tsc, expo lint, jest (724 tests). Not yet on a device (Play checks need a build
installed from Google Play).

## Push notifications (branch `feat/push-notifications`, 2026-12-01)

- `@react-native-firebase/app` + `messaging` for the FCM token on both platforms; display,
  Android channels and taps through `expo-notifications` (no Notifee).
- Firebase is on only when `brand/firebase/` (or the EAS file env vars) has files for this
  build's app id: the old Cruze EV files serve `com.cruzeev.app`, so production builds get
  push and `.dev` / `.staging` builds build without it (push off). iOS gets static frameworks
  only with Firebase.
- Token: sent to `PUT /auth/fcm` after sign-in, after notifications are allowed (setup and
  Profile), and on refresh; once per account and token; a failed send retries next time.
- Channels as in the old app; pushes in the foreground show as banners; data-only pushes in
  the background are shown by the app; the background handler registers once in `index.ts`.
- Taps (also the one that launched the app): charging start / soc → Active Charging, end →
  Charging Complete (with `sessionId`, else Charging History), everything else → Notifications.

**Open questions**: #13 (fleet `/fleet/fcm`), #44 (payload `sessionId` and `type` values).

**Verified**: tsc, expo lint, jest (736 tests); production Android release build. Not yet: a
real push on a device (needs a production build on a phone and a push from the backend or the
Firebase console).

## Phase 1: local Android release config (2026-12-03, on `main`, uncommitted)

- `brand.androidVersionCode` (required, no default) → `android.versionCode`. Nexin: 6.
- `plugins/withReleaseSigning.ts`: release signs with the `MYAPP_UPLOAD_*` upload key, debug
  untouched, idempotent, throws on an unexpected Gradle template. `verifyReleaseSigning` runs
  before every release APK/AAB task (task-graph dependency, not the typed task name) and fails
  on missing properties, a missing keystore or a mismatched `APP_ENV`.
- `release:android:{check,prebuild,signing,apk,aab}` scripts, all with `APP_ENV=production`;
  `scripts/release-check.ts` preflight via `expo config`, printing no tokens or keys.

**Deviations**: the plugin is applied in `app.config.ts`'s default export (like
`withPushColour`) because `ExpoConfig.plugins` only types string entries.

**Verified**: tsc, expo lint, jest (86 suites, 761 tests), brand:check,
release:android:check (com.nexinnetwork.app, versionCode 6, api.nexinev.com, push on, Maps
key set). Patch applied to the SDK 58 template from `node_modules/expo/template.tgz`; the
generated guard run under Gradle 9.4.1 against stub release/debug tasks (pass with the real
properties; fails on an empty property, missing keystore, unset or wrong APP_ENV; debug
unaffected). Not yet: prebuild, a real AGP release build, signingReport, APK/AAB, iOS.

## Phase 2: local iOS release config (2026-12-04, on `main`, uncommitted)

- `brand.iosVersion` (optional, falls back to `appVersion`), `brand.iosBuildNumber` (required),
  `brand.appleTeamId` and `brand.iosAppStoreId`. Nexin: 1.1.3 (2). Android stays 0.0.7 (6).
- `remote-notification` background mode when push is on, for data-only pushes on iOS.
- `plugins/withIosReleaseEnv.ts`: Release builds keep the `APP_ENV` of the prebuild, and a build
  phase checks the production app first.
- `release:ios:{check,prebuild,pods}` scripts; the preflight also reads this Mac's certificates
  and provisioning profiles.

**Verified**: tsc, expo lint, jest, brand:check, release:ios:check, release:android:check. The
build phase and `.xcode.env` were generated from the SDK 58 template and run outside Xcode. Not
yet: production prebuild, pod install, an Xcode archive, a real push on an iPhone.

**Open**: the published React Native CLI app's exact source is not known. The copy we have keeps
its session in AsyncStorage as `NEXIN_AUTH_SESSION`, which `migrateLegacyStorage` does not read,
and supports iPad, which this app does not.

## One iOS bundle id for every backend (2026-12-04, on `main`, uncommitted)

- iOS uses `brand.bundleId` for every `APP_ENV`, with push on from the same Firebase file. Android
  ids, push and signing are unchanged.
- `clearOtherBackendData` (iOS) removes the login and cached server data when `APP_ENV` changes.
- `testflight:ios:{check,prebuild,pods,archive,upload}` for internal-only test builds; the
  `release:ios:*` checks reject a project generated for another `APP_ENV`.

**Not yet**: prebuild, an archive, an upload, a real push on an iPhone.
