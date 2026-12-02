/**
 * Client brand values. In a client repo this file, env.ts, map-style.json and
 * assets/ are the ONLY things that change. Run `npm run brand:check` after editing.
 */
import type { BrandConfigInput } from './schema';

const brandConfig = {
  appName: 'Nexin EV',
  // Sent as appName to /auth/app/verify (the old Nexin app sent 'Teyatel'); confirm with backend.
  apiAppName: 'Nexin EV',
  // Same version the old Nexin app shipped (versionName / MARKETING_VERSION 1.0).
  appVersion: '1.0',
  slug: 'nexin-ev',
  scheme: 'nexinev',
  // The ids registered in the Nexin Firebase project (brand/firebase).
  androidPackage: 'com.nexinnetwork.app',
  bundleId: 'com.nexinnetwork.app',
  webDomain: 'nexinev.com',
  owner: 'vamshispack',
  easProjectId: 'f5a159cf-0cac-4138-ade5-6abb57a73c7a',
  deepLinkDomains: [],

  colors: {
    primary: '#0B5A82',
    primaryLight: '#E8F4F9',
    primaryDark: '#083F5C',
    background: '#F3F8FA',
    surface: '#FFFFFF',
    textPrimary: '#0B2735',
    textSecondary: '#526D79',
    textTertiary: '#78909B',
    border: '#D3E1E7',
    borderLight: '#EAF2F5',
    success: '#159A67',
    warning: '#C98208',
    error: '#D63F3F',
  },
  connectorColors: {
    Available: '#159A67',
    Charging: '#287FBE',
    Unavailable: '#D63F3F',
    Faulted: '#D63F3F',
    Reserved: '#C98208',
    Unknown: '#78909B',
  },
  connectorStatusColors: {
    available: { main: '#159A67', tint: '#159A67' },
    preparing: { main: '#C98208', tint: '#C98208' },
    charging: { main: '#287FBE', tint: '#287FBE' },
    suspendedEv: { main: '#C98208', tint: '#C98208' },
    suspendedEvse: { main: '#C98208', tint: '#C98208' },
    finishing: { main: '#C98208', tint: '#C98208' },
    reserved: { main: '#C98208', tint: '#C98208' },
    engaged: { main: '#287FBE', tint: '#287FBE' },
    unavailable: { main: '#D63F3F', tint: '#D63F3F' },
    faulted: { main: '#D63F3F', tint: '#D63F3F' },
    offline: { main: '#D63F3F', tint: '#D63F3F' },
    unknown: { main: '#78909B', tint: '#78909B' },
  },

  appearance: 'light',
  mapStyle: 'grayscale',
  adaptiveIcon: { backgroundColor: '#0B5A82' },
  // darkBackgroundColor is the dark theme's bg (src/shared/theme/palette.ts) for primary #0B5A82.
  splash: { imageWidth: 200, backgroundColor: '#FFFFFF', darkBackgroundColor: '#0A0E0F' },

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
  quickTopUpRupees: [500, 1000, 2000, 5000],
  quickChargeRupees: [100, 200, 500, 1000],
  quickChargeKwh: [5, 10, 20, 30],

  defaultRegion: { lat: 17.4326, lng: 78.4071, latDelta: 0.075, lngDelta: 0.075 },

  features: { fleet: false, coupons: false },
} satisfies BrandConfigInput;

export default brandConfig;
