import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import Animated, {
  cancelAnimation,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Line } from 'react-native-svg';

import { useTheme, withAlpha } from '@/shared/theme';
import { mix } from '@/shared/theme/color';

type RadialBarsProps = {
  // 0..1
  progress: number;
  size: number;
  tone?: 'accent' | 'success';
  // The leading bar pulses while the session is live.
  live?: boolean;
  children?: ReactNode;
};

const AnimatedLine = Animated.createAnimatedComponent(Line);

const BARS = 56;
const PULSE_MS = 900;

// A dial of radial capsule bars around a raised inner disc. Filled bars are longer and shade from
// the deep to the bright tone; the rest stay short and faint; the leading bar is the longest and
// breathes while charging. Still under Reduce Motion.
const RadialBars = ({
  progress,
  size,
  tone = 'accent',
  live = false,
  children,
}: RadialBarsProps) => {
  const t = useTheme();
  const reduceMotion = useReducedMotion();
  const pulse = useSharedValue(1);
  const value = Math.min(1, Math.max(0, progress));
  const lit = Math.round(value * BARS);
  const leading = live && lit > 0 ? lit - 1 : -1;

  const from = tone === 'success' ? t.colors.successText : t.colors.accentPressed;
  const to = tone === 'success' ? t.colors.success : t.colors.accent;
  const off = withAlpha(t.colors.textPrimary, t.scheme === 'dark' ? 0.14 : 0.1);

  const c = size / 2;
  const width = Math.max(3, size * 0.022);
  const outer = c - width;
  const longLen = size * 0.1;
  const shortLen = size * 0.055;
  const inner = outer - longLen - size * 0.04;

  useEffect(() => {
    if (leading < 0 || reduceMotion) {
      cancelAnimation(pulse);
      pulse.set(1);
      return;
    }
    pulse.set(withRepeat(withTiming(0.35, { duration: PULSE_MS }), -1, true));
    return () => cancelAnimation(pulse);
  }, [leading, reduceMotion, pulse]);

  const breathe = useAnimatedProps(() => ({ strokeOpacity: pulse.get() }));

  return (
    <View
      style={[styles.center, { width: size, height: size }]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
    >
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle
          cx={c}
          cy={c}
          r={inner}
          fill={t.colors.surfaceRaised}
          stroke={t.colors.border}
          strokeWidth={t.layout.hairline * 2}
        />
        {Array.from({ length: BARS }, (_, i) => {
          const angle = (i / BARS) * 2 * Math.PI - Math.PI / 2;
          const on = i < lit;
          const len = i === leading ? longLen * 1.18 : on ? longLen : shortLen;
          const cos = Math.cos(angle);
          const sin = Math.sin(angle);
          const line = {
            x1: c + (outer - len) * cos,
            y1: c + (outer - len) * sin,
            x2: c + outer * cos,
            y2: c + outer * sin,
            stroke: on ? mix(from, to, lit > 1 ? i / (lit - 1) : 1) : off,
            strokeWidth: width,
            strokeLinecap: 'round' as const,
          };
          return i === leading ? (
            <AnimatedLine key={i} {...line} animatedProps={breathe} />
          ) : (
            <Line key={i} {...line} />
          );
        })}
      </Svg>
      <View style={[styles.center, { width: inner * 2, height: inner * 2 }]}>{children}</View>
    </View>
  );
};

export default RadialBars;

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
});
