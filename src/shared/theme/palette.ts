import type { BrandConfig, ConnectorState, ConnectorStatus } from '@brand/schema';

import { ensureContrast, hslToHex, hue, mix, readableOn, withAlpha } from './color';

export type ColorScheme = 'light' | 'dark';

export const NEUTRAL_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;
export type NeutralStep = (typeof NEUTRAL_STEPS)[number];

export type Palette = {
  scheme: ColorScheme;
  bg: string;
  // Behind the cards of a sheet: a step darker than the page, so white cards stand out.
  sheet: string;
  surface: string;
  surfaceRaised: string;
  surfaceSunken: string;
  border: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  accent: string;
  accentPressed: string;
  accentSoft: string;
  accentText: string;
  onAccent: string;
  success: string;
  successSoft: string;
  successText: string;
  warning: string;
  warningSoft: string;
  warningText: string;
  danger: string;
  dangerSoft: string;
  dangerText: string;
  onDanger: string;
  connector: Record<ConnectorStatus, string>;
  // Text or icon colour on a connector-coloured fill (map pins), picked by contrast.
  onConnector: Record<ConnectorStatus, string>;
  status: { connector: Record<ConnectorState, { main: string; tint: string }> };
  neutral: Record<NeutralStep, string>;
  overlay: string;
  // Switch thumbs: always the lightest colour, so they stand out on the track in both schemes.
  knob: string;
  skeleton: string;
  skeletonHighlight: string;
};

export const AA_TEXT = 4.5;
export const AA_UI = 3;

const LIGHTNESS: Record<NeutralStep, number> = {
  50: 0.975,
  100: 0.955,
  200: 0.91,
  300: 0.84,
  400: 0.66,
  500: 0.5,
  600: 0.4,
  700: 0.3,
  800: 0.21,
  900: 0.14,
  950: 0.09,
};

export function neutralScale(primary: string): Record<NeutralStep, string> {
  const h = hue(primary);

  return Object.fromEntries(
    NEUTRAL_STEPS.map(step => [step, hslToHex(h, step >= 700 ? 0.14 : 0.1, LIGHTNESS[step])]),
  ) as Record<NeutralStep, string>;
}

type DarkNeutrals = {
  bg: string;
  surface: string;
  surfaceRaised: string;
  surfaceSunken: string;
  border: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
};

// Near-black with a trace of the brand hue, surfaces a small even step apart, edges as faint
// light, and off-white text, so dark mode reads deep rather than grey.
function darkNeutrals(primary: string): DarkNeutrals {
  const h = hue(primary);
  const surfaceRaised = hslToHex(h, 0.12, 0.115);

  return {
    bg: hslToHex(h, 0.2, 0.05),
    surface: hslToHex(h, 0.15, 0.085),
    surfaceRaised,
    surfaceSunken: hslToHex(h, 0.18, 0.06),
    border: mix(surfaceRaised, '#FFFFFF', 0.07),
    borderStrong: mix(surfaceRaised, '#FFFFFF', 0.14),
    textPrimary: hslToHex(h, 0.12, 0.95),
    textSecondary: hslToHex(h, 0.08, 0.72),
    textTertiary: hslToHex(h, 0.07, 0.56),
  };
}

function onFill(fill: string, darkText: string): string {
  const pick = readableOn(fill, darkText);

  return pick === '#FFFFFF' ? pick : ensureContrast(pick, [fill], AA_TEXT, 'darken');
}

type StatusTokens = { base: string; soft: string; text: string };

function status(
  color: string,
  surfaces: string[],
  surface: string,
  scheme: ColorScheme,
): StatusTokens {
  const dir = scheme === 'light' ? 'darken' : 'lighten';
  const base = ensureContrast(color, surfaces, AA_UI, dir);
  const soft = mix(surface, base, scheme === 'light' ? 0.12 : 0.15);
  const text = ensureContrast(base, [...surfaces, soft], AA_TEXT, dir);

  return { base, soft, text };
}

export function buildPalette(brand: BrandConfig, scheme: ColorScheme): Palette {
  const c = brand.colors;
  const neutral = neutralScale(c.primary);
  const light = scheme === 'light';
  const dir = light ? 'darken' : 'lighten';

  const dark = darkNeutrals(c.primary);

  const bg = light ? (c.background ?? mix(neutral[50], neutral[100], 0.7)) : dark.bg;
  const surface = light ? (c.surface ?? '#FFFFFF') : dark.surface;
  const surfaceRaised = light ? surface : dark.surfaceRaised;
  const surfaceSunken = light ? mix(neutral[100], neutral[200], 0.45) : dark.surfaceSunken;
  const surfaces = [bg, surface, surfaceRaised, surfaceSunken];

  const accent = light
    ? c.accentFill
    : ensureContrast(c.accentFill, [bg, surface], AA_UI, 'lighten');
  const accentSoft = mix(surface, accent, light ? 0.12 : 0.16);
  const accentText = light
    ? ensureContrast(c.accentText, [bg, surface, surfaceRaised, accentSoft], AA_TEXT, 'darken')
    : ensureContrast(accent, [bg, surface, surfaceRaised, accentSoft], AA_TEXT, 'lighten');

  const textPrimary = light ? c.textPrimary : dark.textPrimary;
  const darkText = light ? c.textPrimary : neutral[950];
  const onAccent = onFill(accent, darkText);

  const success = status(c.success, surfaces, surface, scheme);
  const warning = status(c.warning, surfaces, surface, scheme);
  const danger = status(c.error, surfaces, surface, scheme);

  return {
    scheme,
    bg,
    sheet: light ? mix(bg, c.textPrimary, 0.035) : bg,
    surface,
    surfaceRaised,
    surfaceSunken,
    border: light ? (c.border ?? neutral[200]) : dark.border,
    borderStrong: light ? neutral[300] : dark.borderStrong,
    textPrimary: ensureContrast(textPrimary, surfaces, AA_TEXT, dir),
    textSecondary: ensureContrast(
      light ? c.textSecondary : dark.textSecondary,
      surfaces,
      AA_TEXT,
      dir,
    ),
    textTertiary: ensureContrast(
      light ? c.textTertiary : dark.textTertiary,
      surfaces,
      AA_TEXT,
      dir,
    ),
    accent,
    accentPressed: mix(accent, light ? '#000000' : '#FFFFFF', 0.12),
    accentSoft,
    accentText,
    onAccent,
    success: success.base,
    successSoft: success.soft,
    successText: success.text,
    warning: warning.base,
    warningSoft: warning.soft,
    warningText: warning.text,
    danger: danger.base,
    dangerSoft: danger.soft,
    dangerText: danger.text,
    onDanger: onFill(danger.base, darkText),
    connector: brand.connectorColors,
    onConnector: Object.fromEntries(
      Object.entries(brand.connectorColors).map(([key, fill]) => [key, onFill(fill, darkText)]),
    ) as Record<ConnectorStatus, string>,
    status: { connector: brand.connectorStatusColors },
    neutral,
    overlay: light ? withAlpha(neutral[950], 0.45) : withAlpha('#000000', 0.7),
    knob: light ? surface : dark.textPrimary,
    skeleton: light ? mix(surface, neutral[300], 0.45) : mix(surfaceRaised, '#FFFFFF', 0.05),
    skeletonHighlight: light
      ? mix(surface, neutral[300], 0.15)
      : mix(surfaceRaised, '#FFFFFF', 0.1),
  };
}
