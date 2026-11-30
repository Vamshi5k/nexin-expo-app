import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { ChevronRight, Zap } from 'lucide-react-native';
import Animated, {
  FadeInDown,
  FadeOutDown,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { AppPressable, AppText } from '@/shared/components';

import { useTheme, withAlpha } from '@/shared/theme';

import { formatPaise } from '@/shared/utils/money';

import { RESUME_COPY } from '../constants/charging.constants';
import { useResumeCharging } from '../hooks/useResumeCharging';
import type { ResumePlacement } from '../utils/resume';

type ResumeChargingBarProps = {
  placement: ResumePlacement;
  style?: StyleProp<ViewStyle>;
};

const BADGE = 40;
const HALO_MS = 1400;
const BAR = 3;

// A live mini card for the running session: a bolt badge with a soft breathing halo, "Charging ·
// 00:20:19" over the station, the amount so far, and a thin line of progress toward the limit.
// Several sessions collapse to a count. Solid surface, still under Reduce Motion.
const ResumeChargingBar = ({ placement, style }: ResumeChargingBarProps) => {
  const t = useTheme();
  const resume = useResumeCharging(placement);
  const reduceMotion = useReducedMotion();
  const halo = useSharedValue(0);

  useEffect(() => {
    if (!resume.visible || reduceMotion) return;
    halo.set(withRepeat(withTiming(1, { duration: HALO_MS }), -1, false));
    return () => cancelAnimation(halo);
  }, [resume.visible, reduceMotion, halo]);

  const haloStyle = useAnimatedStyle(() => ({
    opacity: 0.35 * (1 - halo.get()),
    transform: [{ scale: 1 + 0.35 * halo.get() }],
  }));

  if (!resume.visible) return null;

  const many = resume.count > 1;
  const top = many
    ? RESUME_COPY.many(resume.count)
    : resume.elapsed
      ? RESUME_COPY.live(resume.elapsed)
      : RESUME_COPY.one;
  const bottom = many ? RESUME_COPY.manyBody : resume.stationName;

  return (
    <Animated.View entering={FadeInDown} exiting={FadeOutDown} style={style}>
      <AppPressable
        onPress={resume.open}
        feedback="scale"
        haptic="light"
        accessibilityRole="button"
        accessibilityLabel={many ? RESUME_COPY.many(resume.count) : RESUME_COPY.one}
        accessibilityHint={many ? RESUME_COPY.hintMany : RESUME_COPY.hint}
        style={[
          styles.card,
          {
            borderRadius: t.radius.card,
            borderWidth: t.layout.hairline,
            borderColor: t.colors.borderStrong,
            backgroundColor: t.colors.surfaceRaised,
          },
        ]}
      >
        <View
          style={[
            styles.row,
            {
              gap: t.space[3],
              paddingVertical: t.space[2] + t.space[1] / 2,
              paddingHorizontal: t.space[3],
            },
          ]}
        >
          <View style={[styles.center, { width: BADGE, height: BADGE }]}>
            <Animated.View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                haloStyle,
                { borderRadius: t.radius.pill, backgroundColor: t.colors.accent },
              ]}
            />
            <View
              style={[
                styles.center,
                StyleSheet.absoluteFill,
                { borderRadius: t.radius.pill, backgroundColor: t.colors.accent },
              ]}
            >
              <Zap
                color={t.colors.onAccent}
                fill={t.colors.onAccent}
                size={t.icon.control}
                strokeWidth={t.icon.stroke}
              />
            </View>
          </View>

          <View style={[styles.grow, { gap: t.space[1] / 2 }]}>
            <AppText
              variant="caption"
              tabular
              numberOfLines={1}
              style={{ color: t.colors.accentText, fontFamily: t.type.headline.fontFamily }}
            >
              {top}
            </AppText>
            {bottom ? (
              <AppText
                variant="subhead"
                numberOfLines={1}
                style={{ fontFamily: t.type.headline.fontFamily }}
              >
                {bottom}
              </AppText>
            ) : null}
          </View>

          {!many && resume.spentPaise !== null ? (
            <AppText variant="subhead" tabular style={{ fontFamily: t.type.headline.fontFamily }}>
              {formatPaise(resume.spentPaise)}
            </AppText>
          ) : null}
          <View
            style={[
              styles.center,
              {
                width: t.space[6] + t.space[1],
                height: t.space[6] + t.space[1],
                borderRadius: t.radius.pill,
                backgroundColor: t.colors.surfaceSunken,
              },
            ]}
          >
            <ChevronRight color={t.colors.textSecondary} size={t.icon.meta} strokeWidth={2} />
          </View>
        </View>

        {!many && resume.progress !== null ? (
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{ height: BAR, backgroundColor: withAlpha(t.colors.accent, 0.15) }}
          >
            <View
              style={{
                width: `${Math.round(resume.progress * 100)}%`,
                height: BAR,
                backgroundColor: t.colors.accent,
              }}
            />
          </View>
        ) : null}
      </AppPressable>
    </Animated.View>
  );
};

export default ResumeChargingBar;

const styles = StyleSheet.create({
  card: { overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1 },
});
