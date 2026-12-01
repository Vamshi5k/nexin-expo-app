/**
 * Dynamic Expo config. Everything client-specific comes from brand/; everything
 * secret or machine-specific comes from process.env (EAS env vars or a local .env).
 * See docs/WHITE_LABEL.md and .env.example.
 */
// Expo compiles this file but not the TypeScript files it imports; tsx's require
// hook lets brand/*.ts load. Must stay the first import.
import type { ConfigContext, ExpoConfig } from 'expo/config';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import 'tsx/cjs';

import brandConfig from './brand/brand.config';
import { resolveAppEnv, resolveEnv, type AppEnv } from './brand/env';
import { parseBrand } from './brand/schema';

const APP_ENV = resolveAppEnv(process.env.APP_ENV);
const brand = parseBrand(brandConfig);
const env = resolveEnv(APP_ENV, {
  API_HOST: process.env.API_HOST,
  SOCKET_URL: process.env.SOCKET_URL,
  CLIENT_TOKEN: process.env.CLIENT_TOKEN,
});

const VARIANT: Record<AppEnv, { id: string; scheme: string; name: string }> = {
  development: { id: '.dev', scheme: '-dev', name: ' (Dev)' },
  staging: { id: '.staging', scheme: '-staging', name: ' (Stg)' },
  production: { id: '', scheme: '', name: '' },
};
const variant = VARIANT[APP_ENV];

function firebaseFile(envVar: string | undefined, localName: string): string | undefined {
  if (envVar) return envVar;
  const local = resolve(__dirname, 'brand/firebase', localName);
  return existsSync(local) ? `./brand/firebase/${localName}` : undefined;
}

// "en-IN" -> "in"; a locale without a region keeps the App Store default.
function storeCountry(locale: string): string | undefined {
  return locale.split('-')[1]?.toLowerCase();
}

const USER_INTERFACE_STYLE = {
  system: 'automatic',
  light: 'light',
  dark: 'dark',
} as const satisfies Record<typeof brand.appearance, NonNullable<ExpoConfig['userInterfaceStyle']>>;

// The status bar's first frame, before JS sets it: dark icons for a light-first brand.
const STATUS_BAR_PLUGIN: [string, object][] =
  brand.appearance === 'system'
    ? []
    : [['expo-status-bar', { style: brand.appearance === 'light' ? 'dark' : 'light' }]];

const ANDROID_KEEP_RULES = [
  '-keep class * extends androidx.room.RoomDatabase { <init>(); }',
  '-keep class androidx.work.impl.WorkDatabase_Impl { *; }',
].join('\n');

const scheme = `${brand.scheme}${variant.scheme}`;

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: `${brand.appName}${variant.name}`,
  slug: brand.slug,
  owner: brand.owner,
  scheme,
  version: '1.0.0',
  platforms: ['ios', 'android'],
  orientation: 'portrait',
  // Automatic so the in-app Appearance setting can follow the phone; the brand's choice is the
  // in-app default (ThemeProvider), not a native lock.
  userInterfaceStyle: USER_INTERFACE_STYLE.system,
  icon: './brand/assets/icon.png',

  ios: {
    bundleIdentifier: `${brand.bundleId}${variant.id}`,
    supportsTablet: false,
    googleServicesFile: firebaseFile(
      process.env.GOOGLE_SERVICE_INFO_PLIST,
      'GoogleService-Info.plist',
    ),
    associatedDomains: brand.deepLinkDomains.map(d => `applinks:${d}`),
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      // The update prompt looks the app up in this country's App Store (the US one by default).
      AppStoreCountry: storeCountry(brand.locale),
      ...(brand.iosAppStoreId ? { AppStoreID: brand.iosAppStoreId } : {}),
    },
  },

  android: {
    package: `${brand.androidPackage}${variant.id}`,
    adaptiveIcon: {
      foregroundImage: './brand/assets/adaptive-icon.png',
      backgroundColor: brand.adaptiveIcon.backgroundColor,
    },
    predictiveBackGestureEnabled: false,
    googleServicesFile: firebaseFile(process.env.GOOGLE_SERVICES_JSON, 'google-services.json'),
    intentFilters: brand.deepLinkDomains.length
      ? [
          {
            action: 'VIEW',
            autoVerify: true,
            data: brand.deepLinkDomains.map(host => ({ scheme: 'https', host })),
            category: ['BROWSABLE', 'DEFAULT'],
          },
        ]
      : undefined,
  },

  plugins: [
    'expo-router',
    ...STATUS_BAR_PLUGIN,
    [
      'expo-build-properties',
      {
        // R8 shrinks release builds and dropped WorkManager's Room database (made by reflection),
        // so the app crashed on launch.
        android: { extraProguardRules: ANDROID_KEEP_RULES },
      },
    ],
    [
      'expo-splash-screen',
      {
        image: './brand/assets/splash.png',
        imageWidth: brand.splash.imageWidth,
        resizeMode: 'contain',
        backgroundColor: brand.splash.backgroundColor,
        // A light-first brand keeps the light splash in dark mode, so launch matches the app.
        ...(brand.splash.darkBackgroundColor && brand.appearance !== 'light'
          ? {
              dark: {
                image: './brand/assets/splash.png',
                backgroundColor: brand.splash.darkBackgroundColor,
              },
            }
          : {}),
      },
    ],
    [
      'expo-location',
      {
        locationWhenInUsePermission: `${brand.appName} uses your location to show charging stations near you.`,
      },
    ],
    [
      'react-native-maps',
      {
        androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_ANDROID_KEY,
        iosGoogleMapsApiKey: process.env.GOOGLE_MAPS_IOS_KEY,
      },
    ],
    [
      'expo-camera',
      {
        cameraPermission: `${brand.appName} uses the camera to scan charger QR codes.`,
        microphonePermission: false,
        recordAudioAndroid: false,
      },
    ],
    [
      'expo-notifications',
      { icon: './brand/assets/notification-icon.png', color: brand.colors.primary },
    ],
  ],

  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },

  extra: {
    appEnv: APP_ENV,
    env,
    brand,
    maps: {
      googleOnIos: Boolean(process.env.GOOGLE_MAPS_IOS_KEY),
      googleOnAndroid: Boolean(process.env.GOOGLE_MAPS_ANDROID_KEY),
    },
    ...(brand.easProjectId ? { eas: { projectId: brand.easProjectId } } : {}),
  },
});
