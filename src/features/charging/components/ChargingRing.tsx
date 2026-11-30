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
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { useTheme } from '@/shared/theme';

type ChargingRingProps = {
  // 0..1, or null when nothing says how far along the session is.
  progress: number | null;
  size: number;
  // 'success' once the session has ended.
  tone?: 'accent' | 'success';
  // Track colour; the hero puts the ring on a wash, so it passes a lighter one.
  track?: string;
  children?: ReactNode;
};

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const FILL_MS = 700;
const SPIN_MS = 2400;
const ARC = 0.22;

// The live session's hero: a thick accent ring with rounded caps and a soft gradient. Without a
// known progress it shows a short arc turning slowly instead of a made-up fill.
const ChargingRing = ({ progress, size, tone = 'accent', track, children }: ChargingRingProps) => {
  const t = useTheme();
  const reduceMotion = useReducedMotion();
  const stroke = Math.round(size * 0.075);
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  const fill = useSharedValue(progress ?? ARC);
  const spin = useSharedValue(0);
  const known = progress !== null;

  useEffect(() => {
    const target = progress ?? ARC;
    fill.set(reduceMotion ? target : withTiming(target, { duration: FILL_MS }));
  }, [progress, reduceMotion, fill]);

  useEffect(() => {
    if (known || reduceMotion) {
      cancelAnimation(spin);
      spin.set(0);
      return;
    }
    spin.set(withRepeat(withTiming(360, { duration: SPIN_MS, easing: Easing.linear }), -1));
    return () => cancelAnimation(spin);
  }, [known, reduceMotion, spin]);

  const arc = useAnimatedProps(() => ({ strokeDashoffset: length * (1 - fill.get()) }));
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.get() - 90}deg` }] }));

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
          <Defs>
            <LinearGradient id="charging-ring" x1="0" y1="0" x2="1" y2="1">
              <Stop
                offset="0"
                stopColor={tone === 'success' ? t.colors.success : t.colors.accent}
              />
              <Stop
                offset="1"
                stopColor={tone === 'success' ? t.colors.successText : t.colors.accentPressed}
              />
            </LinearGradient>
          </Defs>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={track ?? t.colors.surfaceSunken}
            strokeWidth={stroke}
            fill="none"
          />
          <AnimatedCircle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke="url(#charging-ring)"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={length}
            animatedProps={arc}
            fill="none"
          />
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
