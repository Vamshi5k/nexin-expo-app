import { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';

import { RefreshCw, WifiOff } from 'lucide-react-native';
import Animated, { FadeIn, FadeInDown, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AppButton from './AppButton';
import AppText from './AppText';

import { useTheme } from '@/shared/theme';

import { OFFLINE_COPY, recheckOnline, useOffline } from '@/core/network';

const ICON_BOX = 84;
const DOT = 14;

// Covers the app while it is offline (A9). The screens underneath stay mounted, so a live
// charging session or a half-filled form is still there when the connection comes back, and
// the screen leaves on its own once it does.
const AppOfflineScreen = () => {
  const offline = useOffline();

  return offline ? <OfflineCover /> : null;
};

const OfflineCover = () => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [checking, setChecking] = useState(false);
  const [stillOffline, setStillOffline] = useState(false);

  // Back must not navigate the screens hidden underneath.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, []);

  const retry = async () => {
    if (checking) return;

    setChecking(true);
    const ok = await recheckOnline();
    setChecking(false);
    setStillOffline(!ok);
  };

  return (
    <Animated.View
      entering={FadeIn.duration(t.motion.duration)}
      exiting={FadeOut.duration(t.motion.durationFast)}
      accessibilityViewIsModal
      style={[
        StyleSheet.absoluteFill,
        styles.center,
        {
          zIndex: 1000,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
          paddingHorizontal: t.layout.screenPadding + t.space[2],
          backgroundColor: t.colors.bg,
        },
      ]}
    >
      <Animated.View
        entering={FadeInDown.duration(t.motion.durationSlow)}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[styles.center, styles.stretch, { gap: t.space[4] }]}
      >
        <View
          style={[
            styles.center,
            {
              width: ICON_BOX,
              height: ICON_BOX,
              borderRadius: t.radius.pill,
              backgroundColor: t.colors.accentSoft,
            },
          ]}
        >
          <WifiOff color={t.colors.accentText} size={28} strokeWidth={t.icon.stroke} />
          <View
            style={[
              styles.dot,
              {
                width: DOT,
                height: DOT,
                borderRadius: t.radius.pill,
                borderWidth: 2,
                borderColor: t.colors.bg,
                backgroundColor: t.colors.danger,
              },
            ]}
          />
        </View>

        <View style={[styles.center, { gap: t.space[2] }]}>
          <AppText variant="title3" accessibilityRole="header" align="center">
            {OFFLINE_COPY.title}
          </AppText>
          <AppText variant="callout" tone="secondary" align="center">
            {OFFLINE_COPY.body}
          </AppText>
        </View>

        {stillOffline && !checking ? (
          <View
            style={{
              paddingHorizontal: t.space[3],
              paddingVertical: t.space[1] + 2,
              borderRadius: t.radius.pill,
              backgroundColor: t.colors.dangerSoft,
            }}
          >
            <AppText variant="caption" tone="danger" align="center">
              {OFFLINE_COPY.stillOffline}
            </AppText>
          </View>
        ) : null}

        <AppButton
          label={checking ? OFFLINE_COPY.checking : OFFLINE_COPY.retry}
          icon={RefreshCw}
          onPress={() => void retry()}
          loading={checking}
          fullWidth
          style={{ marginTop: t.space[2] }}
        />
      </Animated.View>
    </Animated.View>
  );
};

export default AppOfflineScreen;

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  stretch: {
    alignSelf: 'stretch',
  },
  dot: {
    position: 'absolute',
    top: 10,
    right: 10,
  },
});
