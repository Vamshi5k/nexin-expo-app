import type { MapStyleElement } from 'react-native-maps';

import { mix, toGray } from '@/shared/theme/color';
import type { Palette } from '@/shared/theme/palette';

import type { BrandConfig } from '@/core/config';

type MapColors = Pick<
  Palette,
  | 'scheme'
  | 'bg'
  | 'surface'
  | 'surfaceRaised'
  | 'surfaceSunken'
  | 'border'
  | 'borderStrong'
  | 'textTertiary'
  | 'accent'
>;

export type MapStyleMode = BrandConfig['mapStyle'];

const styler = (rules: Record<string, string | number>) => [rules];

// A dark Google map from the theme, so each brand's dark mode has a matching map. Laid over the
// brand's own style, which hides the clutter (POIs, transit) in both schemes.
export function darkMapStyle(brandStyle: MapStyleElement[], c: MapColors): MapStyleElement[] {
  return [
    ...brandStyle,
    { elementType: 'geometry', stylers: styler({ color: c.surface }) },
    { elementType: 'labels.text.fill', stylers: styler({ color: c.textTertiary }) },
    { elementType: 'labels.text.stroke', stylers: styler({ color: c.bg }) },
    { featureType: 'landscape', stylers: styler({ color: c.bg }) },
    { featureType: 'road', elementType: 'geometry', stylers: styler({ color: c.surfaceRaised }) },
    { featureType: 'road', elementType: 'geometry.stroke', stylers: styler({ color: c.border }) },
    {
      featureType: 'road.highway',
      elementType: 'geometry',
      stylers: styler({ color: c.borderStrong }),
    },
    { featureType: 'water', stylers: styler({ color: mix(c.bg, c.accent, 0.14) }) },
    { featureType: 'poi.park', elementType: 'geometry', stylers: styler({ color: c.surface }) },
  ];
}

// Neutral greys taken from the theme's lightness, so the coloured pins are the only hue on it.
export function grayscaleMapStyle(brandStyle: MapStyleElement[], c: MapColors): MapStyleElement[] {
  const light = c.scheme === 'light';
  const land = toGray(light ? c.bg : c.surface);
  const road = toGray(light ? c.surface : c.surfaceRaised);
  const water = toGray(light ? mix(c.surfaceSunken, c.borderStrong, 0.5) : c.bg);
  const park = toGray(light ? c.surfaceSunken : mix(c.surface, c.surfaceRaised, 0.5));

  return [
    ...brandStyle,
    // Catches anything not coloured below (road shields, admin areas).
    { stylers: styler({ saturation: -100 }) },
    { elementType: 'geometry', stylers: styler({ color: land }) },
    { elementType: 'labels.text.fill', stylers: styler({ color: toGray(c.textTertiary) }) },
    { elementType: 'labels.text.stroke', stylers: styler({ color: land }) },
    { featureType: 'road', elementType: 'geometry', stylers: styler({ color: road }) },
    {
      featureType: 'road',
      elementType: 'geometry.stroke',
      stylers: styler({ color: toGray(c.border) }),
    },
    {
      featureType: 'road.highway',
      elementType: 'geometry',
      stylers: styler({ color: toGray(c.borderStrong) }),
    },
    { featureType: 'water', elementType: 'geometry', stylers: styler({ color: water }) },
    { featureType: 'poi.park', elementType: 'geometry', stylers: styler({ color: park }) },
  ];
}

export function mapStyleFor(
  mode: MapStyleMode,
  brandStyle: MapStyleElement[],
  c: MapColors,
): MapStyleElement[] {
  if (mode === 'grayscale') return grayscaleMapStyle(brandStyle, c);

  return c.scheme === 'dark' ? darkMapStyle(brandStyle, c) : brandStyle;
}
