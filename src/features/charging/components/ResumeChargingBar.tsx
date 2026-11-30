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

import { useTheme } from '@/shared/theme';

import { RESUME_COPY } from '../constants/charging.constants';
import { useResumeCharging } from '../hooks/useResumeCharging';
import type { ResumePlacement } from '../utils/resume';

type ResumeChargingBarProps = {
  placement: ResumePlacement;
  style?: StyleProp<ViewStyle>;
};

const PULSE_MS = 900;

// "Charging in progress": an accent pill that opens the live session (or the in-progress list
// when there are several). It breathes gently while charging; still under Reduce Motion.
const ResumeChargingBar = ({ placement, style }: ResumeChargingBarProps) => {
  const t = useTheme();
  const resume = useResumeCharging(placement);
  const reduceMotion = useReducedMotion();
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (!resume.visible || reduceMotion) return;
    pulse.set(withRepeat(withTiming(0.35, { duration: PULSE_MS }), -1, true));
    return () => cancelAnimation(pulse);
  }, [resume.visible, reduceMotion, pulse]);

  const dot = useAnimatedStyle(() => ({ opacity: pulse.get() }));

  if (!resume.visible) return null;

  const many = resume.count > 1;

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
          styles.row,
          {
            gap: t.space[3],
            minHeight: t.layout.minTouch + t.space[1],
            paddingLeft: t.space[2],
            paddingRight: t.space[4],
            borderRadius: t.radius.pill,
            backgroundColor: t.colors.accent,
          },
        ]}
      >
        <View
          style={[
            styles.center,
            {
              width: t.space[8],
              height: t.space[8],
              borderRadius: t.radius.pill,
              backgroundColor: t.colors.accentPressed,
            },
          ]}
        >
          <Zap color={t.colors.onAccent} size={t.icon.control} strokeWidth={t.icon.stroke} />
        </View>
        <Animated.View
          style={[
            dot,
            { width: t.space[2], height: t.space[2], borderRadius: t.radius.pill },
            { backgroundColor: t.colors.onAccent },
          ]}
        />
        <AppText
          variant="subhead"
          numberOfLines={1}
          style={[
            styles.grow,
            { color: t.colors.onAccent, fontFamily: t.type.headline.fontFamily },
          ]}
        >
          {many ? RESUME_COPY.many(resume.count) : RESUME_COPY.one}
        </AppText>
        <AppText variant="caption" style={{ color: t.colors.onAccent }}>
          {RESUME_COPY.view}
        </AppText>
        <ChevronRight color={t.colors.onAccent} size={t.icon.meta} strokeWidth={2} />
      </AppPressable>
    </Animated.View>
  );
};

export default ResumeChargingBar;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1 },
});
