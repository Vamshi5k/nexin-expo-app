// Fixed test brand (the Cruze EV values the tests were written for), so the template's
// tests pass whatever client brand/brand.config.ts holds.
import type { BrandConfigInput } from '@brand/schema';

const brandConfig = {
  appName: 'Cruze EV',
  // What the old app sends to /auth/app/verify; the backend already accepts it.
  apiAppName: 'CruzeEV',
  androidVersionCode: 1,
  iosBuildNumber: 1,
  slug: 'cruze-ev',
  scheme: 'cruzeev',
  bundleId: 'com.cruzeev.app',
  androidPackage: 'com.cruzeev.app',
  webDomain: 'cruzeev.com',
  deepLinkDomains: ['cruzeev.com'],
  deleteAccountUrl: 'https://www.cruzeev.in/delete-account',

  colors: {
    primary: '#00C8D0',
    primaryLight: '#E6F8FA',
    primaryDark: '#1A8F99',
    textPrimary: '#0E2E31',
    textSecondary: '#4A6A6E',
    textTertiary: '#7D9B9F',
    borderLight: '#E6F8FA',
    success: '#22C55E',
    warning: '#F59E0B',
    error: '#D32F2F',
    accentText: '#117A83',
  },
  connectorColors: {
    Available: '#16A34A',
    Charging: '#0DD5E3',
    Unavailable: '#EF4444',
    Faulted: '#FFC107',
    Reserved: '#F59E0B',
    Unknown: '#9E9E9E',
  },

  // Light until the driver picks System or Dark in Profile.
  appearance: 'light',
  mapStyle: 'grayscale',
  adaptiveIcon: { backgroundColor: '#FFFFFF' },
  // darkBackgroundColor is the dark theme's bg (src/shared/theme/palette.ts) for primary #00C8D0.
  splash: { imageWidth: 200, backgroundColor: '#FFFFFF', darkBackgroundColor: '#0A0F0F' },

  fontFamily: 'Inter',
  locale: 'en-IN',
  currency: { code: 'INR', symbol: '₹' },
  phoneRegex: '^[6-9]\\d{9}$',
  phoneLength: 10,
  phoneCountryCode: '+91',
  phonePlaceholder: '9876543210',
  taxModel: 'GST_SPLIT',

  minTopUpRupees: 100,
  minChargeRupees: 100,
  quickTopUpRupees: [100, 200, 500, 1000],
  quickChargeRupees: [100, 200, 500, 1000],
  quickChargeKwh: [5, 10, 20, 30],

  defaultRegion: { lat: 17.4239, lng: 78.3772, latDelta: 0.05, lngDelta: 0.05 },

  features: { fleet: false, coupons: false },
} satisfies BrandConfigInput;

export default brandConfig;
