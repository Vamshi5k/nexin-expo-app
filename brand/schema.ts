/**
 * Brand schema: the contract every client's brand/brand.config.ts must satisfy.
 *
 * Template code (src/, app.config.ts) reads brand values only through this
 * schema. To add a new brand-specific value, add it here with a sensible
 * default, then read it via `src/core/config`.
 */
import { z } from 'zod';

import { darkenUntilContrast } from './lib/contrast';

const hex = z
  .string()
  .regex(/^#([0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/, 'Expected a #RRGGBB or #RRGGBBAA colour');

const version = z.string().regex(/^\d+(\.\d+){0,2}$/, 'Expected e.g. 1.0 or 1.0.0');
const reverseDomain = z
  .string()
  .regex(
    /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/,
    'Expected reverse-DNS, e.g. com.acme.app',
  );

const domain = z
  .string()
  .regex(/^(\*\.)?([a-z0-9-]+\.)+[a-z]{2,}$/, 'Expected a bare domain, e.g. acme.com');

const regexSource = z.string().refine(s => {
  try {
    new RegExp(s);
    return true;
  } catch {
    return false;
  }
}, 'Invalid regular expression');

const INDIAN_STATES =
  'AN|AP|AR|AS|BR|CG|CH|DD|DL|DN|GA|GJ|HP|HR|JH|JK|KA|KL|LA|LD|MH|ML|MN|MP|MZ|NL|OD|OR|PB|PY|RJ|SK|TG|TN|TR|TS|UA|UK|UP|WB';

// State plates (KA01AB1234, DL3CAB1234), Bharat series (22BH1234AA), temporary (T0126KA1234AB).
const INDIAN_REG_NO = `^(?:(?:${INDIAN_STATES})\\d{1,2}[A-Z]{0,3}\\d{4}|\\d{2}BH\\d{4}[A-Z]{1,2}|T\\d{4}(?:${INDIAN_STATES})\\d{4}[A-Z]{1,2})$`;

const positiveInts = z.array(z.number().int().positive()).min(1);

export const CONNECTOR_STATUSES = [
  'Available',
  'Charging',
  'Unavailable',
  'Faulted',
  'Reserved',
  'Unknown',
] as const;
export type ConnectorStatus = (typeof CONNECTOR_STATUSES)[number];

/** Every connector state the app shows, after mapping raw OCPP codes (see connector.ts). */
export const CONNECTOR_STATES = [
  'available',
  'preparing',
  'charging',
  'suspendedEv',
  'suspendedEvse',
  'finishing',
  'reserved',
  'engaged',
  'unavailable',
  'faulted',
  'offline',
  'unknown',
] as const;
export type ConnectorState = (typeof CONNECTOR_STATES)[number];

const statusColor = z.object({ main: hex, tint: hex });

/**
 * Connector status colours: `main` for the pill dot, `tint` for the card wash. Defaults are
 * the CruzeEV app's values (its connector status display); Offline follows its fallback.
 */
const DEFAULT_CONNECTOR_STATUS_COLORS: Record<ConnectorState, { main: string; tint: string }> = {
  available: { main: '#16A34A', tint: '#22C55E' },
  preparing: { main: '#F59E0B', tint: '#F59E0B' },
  charging: { main: '#0DD5E3', tint: '#00C8D0' },
  suspendedEv: { main: '#F59E0B', tint: '#F59E0B' },
  suspendedEvse: { main: '#F59E0B', tint: '#F59E0B' },
  finishing: { main: '#1A8F99', tint: '#00C8D0' },
  reserved: { main: '#F59E0B', tint: '#F59E0B' },
  engaged: { main: '#1A8F99', tint: '#00C8D0' },
  unavailable: { main: '#EF4444', tint: '#D32F2F' },
  faulted: { main: '#D32F2F', tint: '#D32F2F' },
  offline: { main: '#D32F2F', tint: '#D32F2F' },
  unknown: { main: '#9CA3AF', tint: '#9CA3AF' },
};

const BrandObjectSchema = z.object({
  appName: z.string().min(1),
  apiAppName: z.string().min(1).optional(),
  /** Store version shown to users: Android versionName, and iOS unless iosVersion is set. */
  appVersion: version.default('1.0.0'),
  /**
   * Android versionCode. Required, with no default: a fallback of 1 would build an update the
   * Play Store rejects. Raise it above every code on every Play track for each upload.
   */
  androidVersionCode: z.number().int().positive().max(2_100_000_000),
  /** App Store version (CFBundleShortVersionString) when it differs from appVersion. */
  iosVersion: version.optional(),
  /** CFBundleVersion. Required; raise it for each App Store Connect upload of a version. */
  iosBuildNumber: z.number().int().positive(),
  /** Apple Developer team that signs local Xcode builds. */
  appleTeamId: z
    .string()
    .regex(/^[A-Z0-9]{10}$/, 'Expected a 10-character Apple Team ID')
    .optional(),
  /** Expo slug (must match the EAS project). */
  slug: z.string().regex(/^[a-z0-9-]+$/),
  /** Custom URL scheme for deep links. Non-production builds get a "-dev"/"-staging" suffix. */
  scheme: z.string().regex(/^[a-z][a-z0-9+.-]*$/),
  /** iOS bundle identifier for production. */
  bundleId: reverseDomain,
  /** Android application id for production. */
  androidPackage: reverseDomain,
  /**
   * Numeric App Store id (apps.apple.com/app/id<this>) for the update prompt. Optional: without
   * it the App Store is searched by bundle id.
   */
  iosAppStoreId: z.string().regex(/^\d+$/).optional(),
  /** Primary marketing / web domain, e.g. for share links. */
  webDomain: domain,
  /** Domains for iOS universal links and Android app links. */
  deepLinkDomains: z.array(domain).default([]),
  /**
   * Web page where users request account deletion (opened from Profile). Optional: a brand
   * without one gets a "Contact support" path instead, never another brand's page.
   */
  deleteAccountUrl: z.url().optional(),
  /**
   * Build-time fallbacks for the legal and support links. Runtime URLs from GET /client/info
   * win; these are used before it has ever loaded (fresh install offline) or if it omits one.
   */
  links: z
    .object({
      terms: z.url().optional(),
      privacy: z.url().optional(),
      support: z.url().optional(),
    })
    .default({}),

  colors: z.object({
    /** The brand colour. Used for derived tints, the neutral grey hue and notification icons. */
    primary: hex,
    primaryLight: hex,
    primaryDark: hex,
    /**
     * Brand colour as a FILL (primary buttons, active tab, selected chips, progress ring).
     * Defaults to `primary`. Text on it (onAccent) is always computed from contrast, so pick
     * a fill where white or dark text reaches 4.5:1 (brand:check warns if not).
     */
    accentFill: hex.optional(),
    /**
     * Optional light-mode overrides. Leave them out to get the template's neutral defaults
     * (DESIGN.md "neutrals by default"): a near-white grey background, white surfaces and
     * neutral hairline borders, all derived from `primary`'s hue.
     */
    background: hex.optional(),
    surface: hex.optional(),
    textPrimary: hex,
    textSecondary: hex,
    textTertiary: hex,
    border: hex.optional(),
    borderLight: hex,
    success: hex,
    warning: hex,
    error: hex,
    /**
     * Brand colour as TEXT or ICONS on light surfaces (links, selected tab label).
     * Must reach 4.5:1 on white and on `background`. If omitted, it is derived by
     * darkening `primary` until it does. Never use `primary` itself as text.
     */
    accentText: hex.optional(),
  }),
  /** OCPP connector status colours. All statuses are required. */
  connectorColors: z.record(z.enum(CONNECTOR_STATUSES), hex),
  connectorStatusColors: z
    .record(z.enum(CONNECTOR_STATES), statusColor)
    .default(DEFAULT_CONNECTOR_STATUS_COLORS),

  /**
   * Colour scheme the app follows. 'system' follows the device setting; 'light' / 'dark'
   * force one. Maps to Expo's userInterfaceStyle (system -> automatic).
   */
  appearance: z.enum(['system', 'light', 'dark']).default('system'),
  /**
   * Station map look. 'default' keeps Google's colours (themed in dark mode); 'grayscale' draws
   * the map in neutral greys so the coloured pins stand out. Custom styles need the Google
   * provider; Apple Maps (iOS without a Google key) falls back to its muted map type.
   */
  mapStyle: z.enum(['default', 'grayscale']).default('default'),

  /** Android adaptive icon. The foreground image is brand/assets/adaptive-icon.png. */
  adaptiveIcon: z.object({ backgroundColor: hex }).default({ backgroundColor: '#FFFFFF' }),

  /** Splash screen; the image is brand/assets/splash.png (usually the logo). */
  splash: z
    .object({
      /** Rendered width of the splash image in dp. */
      imageWidth: z.number().int().min(50).max(400).default(200),
      backgroundColor: hex.default('#FFFFFF'),
      /** Used when the device is in dark mode; falls back to backgroundColor. */
      darkBackgroundColor: hex.optional(),
    })
    .default({ imageWidth: 200, backgroundColor: '#FFFFFF' }),

  fontFamily: z.string().min(1).default('Inter'),
  /** BCP 47 locale used for number, date and currency formatting. */
  locale: z.string().min(2).default('en-IN'),
  currency: z
    .object({ code: z.string().length(3), symbol: z.string().min(1) })
    .default({ code: 'INR', symbol: '₹' }),

  /** Phone number pattern as a string (it must survive JSON in `extra`); compiled in src. */
  phoneRegex: regexSource.default('^[6-9]\\d{9}$'),
  phoneLength: z.number().int().positive().default(10),
  /** Dialling code shown as a fixed prefix in the phone input. Display only; not sent. */
  phoneCountryCode: z
    .string()
    .regex(/^\+\d{1,4}$/, 'Expected e.g. +91')
    .default('+91'),
  /** Example number shown as the phone input placeholder. */
  phonePlaceholder: z.string().min(1).default('9876543210'),
  /** Example vehicle registration number shown in vehicle forms. */
  regNoPlaceholder: z.string().min(1).default('KA01AB1234'),
  /** Registration number pattern, matched in capitals without spaces or dashes. */
  regNoRegex: regexSource.default(INDIAN_REG_NO),
  /** GST_SPLIT = CGST + SGST shown separately; SINGLE = one tax line. */
  taxModel: z.enum(['GST_SPLIT', 'SINGLE']).default('GST_SPLIT'),

  /** Whole rupees; convert to paise in src before any arithmetic. */
  minTopUpRupees: z.number().int().positive(),
  /** The least a charging session may cost; Start stays off below it. */
  minChargeRupees: z.number().int().positive().default(100),
  quickTopUpRupees: positiveInts,
  quickChargeRupees: positiveInts,
  quickChargeKwh: z.array(z.number().positive()).min(1),

  /** Map region shown before the user's location is known. */
  defaultRegion: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    latDelta: z.number().positive(),
    lngDelta: z.number().positive(),
  }),

  /** Build-time fallback only. Runtime flags from GET /client/info win. */
  features: z
    .object({ fleet: z.boolean(), coupons: z.boolean() })
    .default({ fleet: false, coupons: false }),

  /** EAS project id (from `eas init`). Optional until the client's EAS project exists. */
  easProjectId: z.uuid().optional(),
  /** Expo account / organisation that owns the EAS project. */
  owner: z.string().min(1).optional(),
});

/**
 * A grey at least as dark as any derived neutral light background or sunken surface
 * (src/shared/theme/palette.ts). Text that passes on it passes on all of them.
 */
export const DERIVED_LIGHT_SURFACE_FLOOR = '#E8ECEC';

/** The light surfaces accentText must be readable on. */
export function lightSurfaces(colors: { background?: string }): string[] {
  return ['#FFFFFF', colors.background ?? DERIVED_LIGHT_SURFACE_FLOOR];
}

export const BrandSchema = BrandObjectSchema.transform(b => ({
  ...b,
  apiAppName: b.apiAppName ?? b.appName.replace(/\s+/g, ''),
  colors: {
    ...b.colors,
    accentFill: b.colors.accentFill ?? b.colors.primary,
    accentText:
      b.colors.accentText ?? darkenUntilContrast(b.colors.primary, lightSurfaces(b.colors)),
  },
}));

/** Brand config as written in brand.config.ts (defaults may be omitted). */
export type BrandConfigInput = z.input<typeof BrandSchema>;
/** Fully resolved brand config (defaults applied). */
export type BrandConfig = z.output<typeof BrandSchema>;

/** Marker for values a new client must fill in. brand:check fails if any remain. */
export const PLACEHOLDER = 'CHANGE_ME';

export function findPlaceholders(value: unknown, path: string[] = []): string[] {
  if (typeof value === 'string') {
    return value.includes(PLACEHOLDER) ? [path.join('.') || '(root)'] : [];
  }
  if (Array.isArray(value)) {
    return value.flatMap((v, i) => findPlaceholders(v, [...path, String(i)]));
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([k, v]) => findPlaceholders(v, [...path, k]));
  }
  return [];
}

export function parseBrand(input: unknown): BrandConfig {
  const result = BrandSchema.safeParse(input);
  if (!result.success) {
    throw new Error(`Invalid brand config:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
