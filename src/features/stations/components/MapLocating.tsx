import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/shared/components';

import { useTheme } from '@/shared/theme';

import { MAP_COPY } from '../constants/stations.constants';

const DOT = 14;
const HALO_MS = 1500;

// Shown until the map knows where the user is: a location dot with a soft halo breathing out.
const MapLocating = () => {
  const t = useTheme();
  const reduceMotion = useReducedMotion();
  const halo = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    halo.set(withRepeat(withTiming(1, { duration: HALO_MS, easing: Easing.out(Easing.quad) }), -1));
    return () => cancelAnimation(halo);
  }, [reduceMotion, halo]);

  const ring = useAnimatedStyle(() => ({
    opacity: 0.4 * (1 - halo.get()),
    transform: [{ scale: 1 + 3 * halo.get() }],
  }));

  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        styles.center,
        { gap: t.space[4], backgroundColor: t.colors.surfaceSunken },
      ]}
      accessibilityRole="progressbar"
      accessibilityLabel={MAP_COPY.locatingYou}
    >
      <View style={[styles.center, { width: DOT * 4, height: DOT * 4 }]}>
        <Animated.View
          style={[
            styles.dot,
            ring,
            { borderRadius: t.radius.pill, backgroundColor: t.colors.accent },
          ]}
        />
        <View
          style={[
            styles.dot,
            {
              borderRadius: t.radius.pill,
              borderWidth: 3,
              borderColor: t.colors.surfaceRaised,
              backgroundColor: t.colors.accent,
            },
          ]}
        />
      </View>
      <AppText variant="subhead" tone="secondary">
        {MAP_COPY.locatingYou}
      </AppText>
    </View>
  );
};

export default MapLocating;

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', width: DOT, height: DOT },
});
