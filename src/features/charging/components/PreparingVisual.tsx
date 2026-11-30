import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { Check, CircleAlert, Clock, Zap, type LucideIcon } from 'lucide-react-native';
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
import Svg, { Circle } from 'react-native-svg';

import { useTheme } from '@/shared/theme';

import type { StartPhase } from '../hooks/useStartCharging';

type PreparingVisualProps = {
  phase: StartPhase;
  // 1 → 0 over the wait for StartTransaction.
  remaining: number;
};

const SIZE = 112;
const STROKE = 5;
const R = (SIZE - STROKE) / 2;
const LENGTH = 2 * Math.PI * R;
const ARC = 0.22;
const SPIN_MS = 1400;
const TICK_MS = 1000;
const BREATHE_MS = 1600;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type Look = {
  icon: LucideIcon;
  soft: 'accentSoft' | 'successSoft' | 'dangerSoft' | 'warningSoft';
  ink: 'accentText' | 'successText' | 'dangerText' | 'warningText';
  ring: 'accent' | 'success' | 'danger' | 'warning';
};

const LOOK: Record<Exclude<StartPhase, 'idle'>, Look> = {
  starting: { icon: Zap, soft: 'accentSoft', ink: 'accentText', ring: 'accent' },
  waiting: { icon: Zap, soft: 'accentSoft', ink: 'accentText', ring: 'accent' },
  started: { icon: Check, soft: 'successSoft', ink: 'successText', ring: 'success' },
  failed: { icon: CircleAlert, soft: 'dangerSoft', ink: 'dangerText', ring: 'danger' },
  timeout: { icon: Clock, soft: 'warningSoft', ink: 'warningText', ring: 'warning' },
};

// A thin ring around a soft badge. Starting: a short arc turns (the request is on its way).
// Waiting: the ring empties with the time left. After: a full ring in the outcome's colour.
const PreparingVisual = ({ phase, remaining }: PreparingVisualProps) => {
  const t = useTheme();
  const reduceMotion = useReducedMotion();
  const look = phase === 'idle' ? LOOK.starting : LOOK[phase];
  const Icon = look.icon;
  const spinning = phase === 'starting';
  const fill = useSharedValue(spinning ? ARC : 1);
  const spin = useSharedValue(0);
  const breathe = useSharedValue(1);

  const target = spinning ? ARC : phase === 'waiting' ? remaining : phase === 'timeout' ? 0 : 1;

  useEffect(() => {
    fill.set(
      reduceMotion ? target : withTiming(target, { duration: TICK_MS, easing: Easing.linear }),
    );
  }, [target, reduceMotion, fill]);

  useEffect(() => {
    if (!spinning || reduceMotion) {
      cancelAnimation(spin);
      spin.set(0);
      return;
    }
    spin.set(withRepeat(withTiming(360, { duration: SPIN_MS, easing: Easing.linear }), -1));
    return () => cancelAnimation(spin);
  }, [spinning, reduceMotion, spin]);

  useEffect(() => {
    const busy = phase === 'starting' || phase === 'waiting';
    if (!busy || reduceMotion) {
      cancelAnimation(breathe);
      breathe.set(1);
      return;
    }
    breathe.set(withRepeat(withTiming(1.06, { duration: BREATHE_MS }), -1, true));
    return () => cancelAnimation(breathe);
  }, [phase, reduceMotion, breathe]);

  const arc = useAnimatedProps(() => ({ strokeDashoffset: LENGTH * (1 - fill.get()) }));
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.get() - 90}deg` }] }));
  const badge = useAnimatedStyle(() => ({ transform: [{ scale: breathe.get() }] }));

  return (
    <View style={[styles.center, { width: SIZE, height: SIZE }]} accessibilityElementsHidden>
      <Animated.View style={[StyleSheet.absoluteFill, turn]}>
        <Svg width={SIZE} height={SIZE}>
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={R}
            stroke={t.colors.surfaceSunken}
            strokeWidth={STROKE}
            fill="none"
          />
          <AnimatedCircle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={R}
            stroke={t.colors[look.ring]}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={LENGTH}
            animatedProps={arc}
            fill="none"
          />
        </Svg>
      </Animated.View>
      <Animated.View
        style={[
          styles.center,
          badge,
          {
            width: SIZE - 32,
            height: SIZE - 32,
            borderRadius: t.radius.pill,
            backgroundColor: t.colors[look.soft],
          },
        ]}
      >
        <Icon color={t.colors[look.ink]} size={t.space[8]} strokeWidth={t.icon.stroke} />
      </Animated.View>
    </View>
  );
};

export default PreparingVisual;

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
});
