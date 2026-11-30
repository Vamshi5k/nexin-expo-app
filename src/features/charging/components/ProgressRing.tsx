import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import Animated, {
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { useTheme, withAlpha } from '@/shared/theme';

type ProgressRingProps = {
  // 0..1
  progress: number;
  size: number;
  tone?: 'accent' | 'success';
  children?: ReactNode;
};

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const EASE_MS = 600;

// A smooth circular bar with rounded caps; eases to each new value, still under Reduce Motion.
const ProgressRing = ({ progress, size, tone = 'accent', children }: ProgressRingProps) => {
  const t = useTheme();
  const reduceMotion = useReducedMotion();
  const stroke = Math.round(size * 0.09);
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  const value = Math.min(1, Math.max(0, progress));
  const fill = useSharedValue(value);
  const color = tone === 'success' ? t.colors.success : t.colors.accent;

  useEffect(() => {
    fill.set(
      reduceMotion
        ? value
        : withTiming(value, { duration: EASE_MS, easing: Easing.out(Easing.cubic) }),
    );
  }, [value, reduceMotion, fill]);

  const arc = useAnimatedProps(() => ({ strokeDashoffset: length * (1 - fill.get()) }));

  return (
    <View
      style={[styles.center, { width: size, height: size }]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
    >
      <Svg width={size} height={size} style={[StyleSheet.absoluteFill, styles.turn]}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={withAlpha(color, 0.18)}
          strokeWidth={stroke}
          fill="none"
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={length}
          animatedProps={arc}
          fill="none"
        />
      </Svg>
      {children}
    </View>
  );
};

export default ProgressRing;

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  // Start the arc at 12 o'clock.
  turn: { transform: [{ rotate: '-90deg' }] },
});
