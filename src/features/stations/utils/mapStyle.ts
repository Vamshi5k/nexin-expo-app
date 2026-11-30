import type { MapStyleElement } from 'react-native-maps';

import { mix } from '@/shared/theme/color';
import type { Palette } from '@/shared/theme/palette';

type MapColors = Pick<
  Palette,
  'bg' | 'surface' | 'surfaceRaised' | 'border' | 'borderStrong' | 'textTertiary' | 'accent'
>;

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
