/**
 * Dynamic Expo config. Everything client-specific comes from brand/; everything
 * secret or machine-specific comes from process.env (EAS env vars or a local .env).
 * See docs/WHITE_LABEL.md and .env.example.
 */
// Expo compiles this file but not the TypeScript files it imports; tsx's require
// hook lets brand/*.ts load. Must stay the first import.
import type { ConfigContext, ExpoConfig } from 'expo/config';
import { withAndroidManifest, type ConfigPlugin } from 'expo/config-plugins';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import 'tsx/cjs';

import brandConfig from './brand/brand.config';
import { resolveAppEnv, resolveEnv, type AppEnv } from './brand/env';
import { parseBrand } from './brand/schema';
import withIosReleaseEnv from './plugins/withIosReleaseEnv';
import withReleaseSigning from './plugins/withReleaseSigning';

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

const androidPackage = `${brand.androidPackage}${variant.id}`;
// iOS keeps one id for every APP_ENV, so any backend can go to TestFlight with the same Firebase.
const iosBundleId = brand.bundleId;

// Firebase files list the app ids they serve. A file for another id (the production one on an
// Android .dev build) would fail the build, so it is left out and push stays off there.
function servesAndroid(path: string | undefined): path is string {
  if (!path) return false;
  const json = JSON.parse(readFileSync(resolve(__dirname, path), 'utf8')) as {
    client?: { client_info?: { android_client_info?: { package_name?: string } } }[];
  };
  return !!json.client?.some(
    c => c.client_info?.android_client_info?.package_name === androidPackage,
  );
}

function servesIos(path: string | undefined): path is string {
  if (!path) return false;
  const plist = readFileSync(resolve(__dirname, path), 'utf8');
  return plist.includes(`<string>${iosBundleId}</string>`);
}

const androidFirebase = firebaseFile(process.env.GOOGLE_SERVICES_JSON, 'google-services.json');
const iosFirebase = firebaseFile(process.env.GOOGLE_SERVICE_INFO_PLIST, 'GoogleService-Info.plist');
const iosPush = servesIos(iosFirebase);
const androidPush = iosPush && servesAndroid(androidFirebase);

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

// expo-notifications and React Native Firebase both set FCM's default notification colour in
// the manifest, which fails the Android build; the brand colour (expo-notifications) wins.
const FCM_COLOUR = 'com.google.firebase.messaging.default_notification_color';
const withPushColour: ConfigPlugin = expoConfig =>
  withAndroidManifest(expoConfig, mod => {
    const manifest = mod.modResults.manifest;
    manifest.$['xmlns:tools'] = 'http://schemas.android.com/tools';
    for (const meta of manifest.application?.[0]?.['meta-data'] ?? []) {
      if (meta.$['android:name'] === FCM_COLOUR) {
        (meta.$ as Record<string, string>)['tools:replace'] = 'android:resource';
      }
    }
    return mod;
  });

const scheme = `${brand.scheme}${variant.scheme}`;

const buildConfig = ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: `${brand.appName}${variant.name}`,
  slug: brand.slug,
  owner: brand.owner,
  scheme,
  version: brand.appVersion,
  platforms: ['ios', 'android'],
  orientation: 'portrait',
  userInterfaceStyle: USER_INTERFACE_STYLE.system,
  icon: './brand/assets/icon.png',

  ios: {
    bundleIdentifier: iosBundleId,
    version: brand.iosVersion ?? brand.appVersion,
    buildNumber: String(brand.iosBuildNumber),
    appleTeamId: brand.appleTeamId,
    supportsTablet: false,
    googleServicesFile: iosPush ? iosFirebase : undefined,
    // Even an empty list adds the entitlement, which the provisioning profile must then allow.
    associatedDomains: brand.deepLinkDomains.length
      ? brand.deepLinkDomains.map(d => `applinks:${d}`)
      : undefined,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      // Never shown: expo-image and Firebase contain photo code, so Apple requires the text.
      NSPhotoLibraryUsageDescription: `${brand.appName} does not read your photo library. A component it includes requires this message.`,
      AppStoreCountry: storeCountry(brand.locale),
      ...(brand.iosAppStoreId ? { AppStoreID: brand.iosAppStoreId } : {}),
    },
  },

  android: {
    package: androidPackage,
    versionCode: brand.androidVersionCode,
    adaptiveIcon: {
      foregroundImage: './brand/assets/adaptive-icon.png',
      backgroundColor: brand.adaptiveIcon.backgroundColor,
    },
    predictiveBackGestureEnabled: false,
    googleServicesFile: androidPush ? androidFirebase : undefined,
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
        android: { extraProguardRules: ANDROID_KEEP_RULES },
        // React Native Firebase is autolinked even with push off, and its SPM mode needs dynamic.
        ios: { useFrameworks: 'dynamic' },
      },
    ],
    ...(androidPush ? ['@react-native-firebase/app', '@react-native-firebase/messaging'] : []),
    ...(iosPush && !androidPush ? ['./plugins/withFirebaseIosOnly.ts'] : []),
    [
      'expo-splash-screen',
      {
        image: './brand/assets/splash.png',
        imageWidth: brand.splash.imageWidth,
        resizeMode: 'contain',
        backgroundColor: brand.splash.backgroundColor,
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
      {
        icon: './brand/assets/notification-icon.png',
        color: brand.colors.primary,
        // iOS only wakes the app for data-only pushes with this background mode.
        enableBackgroundRemoteNotifications: iosPush,
      },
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
    push: { enabled: androidPush, ios: iosPush },
    maps: {
      googleOnIos: Boolean(process.env.GOOGLE_MAPS_IOS_KEY),
      googleOnAndroid: Boolean(process.env.GOOGLE_MAPS_ANDROID_KEY),
    },
    ...(brand.easProjectId ? { eas: { projectId: brand.easProjectId } } : {}),
  },
});

// React Native Firebase is autolinked even when push is off, so every build needs the fix.
// Release builds must then run with the APP_ENV this project was generated for.
export default (context: ConfigContext): ExpoConfig =>
  withIosReleaseEnv(withReleaseSigning(withPushColour(buildConfig(context)), { appEnv: APP_ENV }), {
    appEnv: APP_ENV,
    bundleId: iosBundleId,
  });
