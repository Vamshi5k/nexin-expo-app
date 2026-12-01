import type { UpdateInfo } from 'expo-in-app-updates';

export type UpdateInfoDto = UpdateInfo;

export type AppUpdate = {
  available: boolean;
  // A version to show ("2.4.0"); Android's store reports a build number, so it has none.
  version: string | null;
  // Play Console priority 4-5: no Later, and Google Play's full-screen update.
  forced: boolean;
};
