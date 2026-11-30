import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { G, Line } from 'react-native-svg';

import { useTheme } from '@/shared/theme';
import { mix } from '@/shared/theme/color';

type ChargingRingProps = {
  // 0..1, or null when nothing says how far along the session is.
  progress: number | null;
  size: number;
  // 'success' once the session has ended.
  tone?: 'accent' | 'success';
  // Unlit segments; the hero puts the ring on a wash, so it passes a lighter one.
  track?: string;
  children?: ReactNode;
};

const AnimatedLine = Animated.createAnimatedComponent(Line);

const SEGMENTS = 44;
// A short lit run that circles round when the progress is unknown.
const RUN = 7;
const SPIN_MS = 2600;
const PULSE_MS = 1100;

// A battery gauge as a ring: short rounded segments light up clockwise from the top, shading
// from the deep accent to the bright one; the leading segment breathes while charging.
// Without a known progress a short run circles round instead of a made-up fill.
const ChargingRing = ({ progress, size, tone = 'accent', track, children }: ChargingRingProps) => {
  const t = useTheme();
  const reduceMotion = useReducedMotion();
  const known = progress !== null;
  const live = tone === 'accent';
  const from = live ? t.colors.accentPressed : t.colors.successText;
  const to = live ? t.colors.accent : t.colors.success;
  const unlit = track ?? t.colors.surfaceSunken;

  const length = Math.round(size * 0.085);
  const width = Math.max(3, Math.round(size * 0.028));
  const outer = size / 2 - width;
  const inner = outer - length;
  const c = size / 2;
  const lit = known ? Math.round(Math.min(1, Math.max(0, progress)) * SEGMENTS) : RUN;

  const spin = useSharedValue(0);
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (known || reduceMotion) {
      cancelAnimation(spin);
      spin.set(0);
      return;
    }
    spin.set(withRepeat(withTiming(360, { duration: SPIN_MS, easing: Easing.linear }), -1));
    return () => cancelAnimation(spin);
  }, [known, reduceMotion, spin]);

  useEffect(() => {
    if (!live || !known || reduceMotion || lit === 0) {
      cancelAnimation(pulse);
      pulse.set(1);
      return;
    }
    pulse.set(withRepeat(withTiming(0.35, { duration: PULSE_MS }), -1, true));
    return () => cancelAnimation(pulse);
  }, [live, known, reduceMotion, lit, pulse]);

  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.get()}deg` }] }));
  const breathe = useAnimatedProps(() => ({ strokeOpacity: pulse.get() }));
  const leading = known && live ? lit - 1 : -1;

  return (
    <View
      style={[styles.center, { width: size, height: size }]}
      accessibilityRole="progressbar"
      accessibilityValue={
        known ? { min: 0, max: 100, now: Math.round((progress ?? 0) * 100) } : undefined
      }
    >
      <Animated.View style={[StyleSheet.absoluteFill, turn]}>
        <Svg width={size} height={size}>
          <G>
            {Array.from({ length: SEGMENTS }, (_, i) => {
              const angle = (i / SEGMENTS) * 2 * Math.PI - Math.PI / 2;
              const on = i < lit;
              const cos = Math.cos(angle);
              const sin = Math.sin(angle);
              const line = {
                x1: c + inner * cos,
                y1: c + inner * sin,
                x2: c + outer * cos,
                y2: c + outer * sin,
                stroke: on ? mix(from, to, lit > 1 ? i / (lit - 1) : 1) : unlit,
                strokeWidth: width,
                strokeLinecap: 'round' as const,
              };
              if (i === leading) return <AnimatedLine key={i} {...line} animatedProps={breathe} />;
              return (
                <Line
                  key={i}
                  {...line}
                  strokeOpacity={on && !known ? 0.35 + (0.65 * (i + 1)) / RUN : 1}
                />
              );
            })}
          </G>
        </Svg>
      </Animated.View>
      {children}
    </View>
  );
};

export default ChargingRing;

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
});
