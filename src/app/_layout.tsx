import { useEffect } from 'react';
import { StyleSheet } from 'react-native';

import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppOfflineScreen, AppPermissionDialog, AppSplashOverlay } from '@/shared/components';

import { AppUpdatePrompt } from '@/features/app-update';
import { AuthProvider, BootErrorScreen, useBoot } from '@/features/auth';
import { RunningSessionsProvider, SocketProvider } from '@/features/charging';
import { ClientConfigProvider } from '@/features/client-config';
import { FleetProvider } from '@/features/fleet';
import { configureForegroundDisplay, PushListener } from '@/features/notifications';

import { ThemeProvider, useTheme } from '@/shared/theme';
import { useBrandFonts } from '@/shared/theme/fonts';

import { log } from '@/core/log';
import { configureReachability } from '@/core/network';
import { screenStatusBar } from '@/shared/utils/statusBar';
import { AppToaster } from '@/shared/utils/toast';

void SplashScreen.preventAutoHideAsync();
configureReachability();
configureForegroundDisplay();

export default function RootLayout() {
  const fonts = useBrandFonts();

  useEffect(() => {
    if (fonts.error)
      log.warn('brand font failed to load; using system font', { error: String(fonts.error) });
  }, [fonts.error]);

  if (!fonts.loaded && !fonts.error) return null;

  return (
    <GestureHandlerRootView style={styles.flex}>
      <SafeAreaProvider>
        <ClientConfigProvider>
          <FleetProvider>
            <AuthProvider>
              <SocketProvider>
                <RunningSessionsProvider>
                  <ThemeProvider>
                    <BottomSheetModalProvider>
                      <AppShell />
                    </BottomSheetModalProvider>
                  </ThemeProvider>
                </RunningSessionsProvider>
              </SocketProvider>
            </AuthProvider>
          </FleetProvider>
        </ClientConfigProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function AppShell() {
  const t = useTheme();
  const boot = useBoot();
  const loading = boot.status === 'loading';

  return (
    <>
      <StatusBar style={t.scheme === 'dark' ? 'light' : 'dark'} />
      {loading ? null : boot.status === 'error' ? (
        <BootErrorScreen onRetry={boot.retry} retrying={boot.retrying} />
      ) : (
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'fade',
            contentStyle: { backgroundColor: t.colors.bg },
            // iOS lets each screen own the status bar; without this it follows the phone's
            // dark mode, white on a light app.
            ...screenStatusBar(t.scheme === 'dark' ? 'light' : 'dark'),
          }}
        />
      )}
      {loading ? null : <AppUpdatePrompt />}
      {loading ? null : <PushListener />}
      <AppOfflineScreen />
      <AppPermissionDialog />
      <AppToaster />
      <AppSplashOverlay ready={!loading} />
    </>
  );
}

const styles = StyleSheet.create({ flex: { flex: 1 } });
