import type { MapStyleElement } from 'react-native-maps';

import brandConfig from '../fixtures/brand.config';
import baseStyle from '@brand/map-style.json';
import { parseBrand } from '@brand/schema';

import { hexToRgb, toGray } from '@/shared/theme/color';
import { buildPalette, type ColorScheme } from '@/shared/theme/palette';

import { darkMapStyle, mapStyleFor } from '@/features/stations/utils/mapStyle';

const brand = parseBrand(brandConfig);
const base = baseStyle as MapStyleElement[];

const colorsOf = (style: MapStyleElement[]) =>
  style.flatMap(rule => rule.stylers.flatMap(s => ('color' in s ? [String(s.color)] : [])));

const lightness = (hex: string) => hexToRgb(hex)[0];

describe('toGray', () => {
  it('drops the hue and keeps greys as they are', () => {
    const [r, g, b] = hexToRgb(toGray('#00C8D0'));
    expect(r).toBe(g);
    expect(g).toBe(b);
    expect(toGray('#808080')).toBe('#808080');
  });
});

describe('grayscale map style', () => {
  it.each<ColorScheme>(['light', 'dark'])('uses only neutral greys in %s mode', scheme => {
    const style = mapStyleFor('grayscale', base, buildPalette(brand, scheme));
    const colors = colorsOf(style);

    expect(colors.length).toBeGreaterThan(0);
    for (const hex of colors) {
      const [r, g, b] = hexToRgb(hex);
      expect([r, g, b]).toEqual([r, r, r]);
    }
  });

  it('keeps the brand rules that hide clutter', () => {
    const style = mapStyleFor('grayscale', base, buildPalette(brand, 'light'));
    expect(style.slice(0, base.length)).toEqual(base);
  });

  it('draws light land in light mode and near-black land in dark mode', () => {
    const landOf = (scheme: ColorScheme) => {
      const style = mapStyleFor('grayscale', base, buildPalette(brand, scheme));
      const rule = style.find(r => r.elementType === 'geometry' && !r.featureType);
      return lightness(colorsOf(rule ? [rule] : [])[0]);
    };

    expect(landOf('light')).toBeGreaterThan(200);
    expect(landOf('dark')).toBeLessThan(40);
  });
});

describe('default map style', () => {
  it('is the brand style in light mode and the themed dark map in dark mode', () => {
    const light = buildPalette(brand, 'light');
    const dark = buildPalette(brand, 'dark');

    expect(mapStyleFor('default', base, light)).toBe(base);
    expect(mapStyleFor('default', base, dark)).toEqual(darkMapStyle(base, dark));
  });
});
