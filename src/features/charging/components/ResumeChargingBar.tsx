import { useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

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
import { useResumeCharging, type ResumeCard } from '../hooks/useResumeCharging';
import type { ResumePlacement } from '../utils/resume';

type ResumeChargingBarProps = {
  placement: ResumePlacement;
  style?: StyleProp<ViewStyle>;
};

type SessionCardProps = {
  card: ResumeCard;
  label: string;
  onOpen: (sessionId: string) => void;
};

const BADGE = 40;
const HALO_MS = 1400;
const BAR = 3;
const DOT = 6;

// One running session: a bolt badge with a soft breathing halo, "Charging · 00:20:19" over the
// station, the amount so far, and a thin line of progress toward the limit.
const SessionCard = ({ card, label, onOpen }: SessionCardProps) => {
  const t = useTheme();
  const reduceMotion = useReducedMotion();
  const halo = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    halo.set(withRepeat(withTiming(1, { duration: HALO_MS }), -1, false));
    return () => cancelAnimation(halo);
  }, [reduceMotion, halo]);

  const haloStyle = useAnimatedStyle(() => ({
    opacity: 0.35 * (1 - halo.get()),
    transform: [{ scale: 1 + 0.35 * halo.get() }],
  }));

  return (
    <AppPressable
      onPress={() => onOpen(card.sessionId)}
      feedback="scale"
      haptic="light"
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={RESUME_COPY.hint}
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
            {card.elapsed ? RESUME_COPY.live(card.elapsed) : RESUME_COPY.one}
          </AppText>
          {card.stationName ? (
            <AppText
              variant="subhead"
              numberOfLines={1}
              style={{ fontFamily: t.type.headline.fontFamily }}
            >
              {card.stationName}
            </AppText>
          ) : null}
        </View>

        {card.spentPaise !== null ? (
          <AppText variant="subhead" tabular style={{ fontFamily: t.type.headline.fontFamily }}>
            {formatPaise(card.spentPaise)}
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

      {card.progress !== null ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ height: BAR, backgroundColor: withAlpha(t.colors.accent, 0.15) }}
        >
          <View
            style={{
              width: `${Math.round(card.progress * 100)}%`,
              height: BAR,
              backgroundColor: t.colors.accent,
            }}
          />
        </View>
      ) : null}
    </AppPressable>
  );
};

// The running sessions above the tab bar or floating on other screens. Several sessions swipe
// sideways, one card each, with dots underneath; a tap opens that session's live screen.
const ResumeChargingBar = ({ placement, style }: ResumeChargingBarProps) => {
  const t = useTheme();
  const resume = useResumeCharging(placement);
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);
  const total = resume.cards.length;
  const gap = t.space[2];
  const current = Math.min(page, total - 1);

  if (!resume.visible) return null;

  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);
  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!width) return;
    setPage(Math.round(event.nativeEvent.contentOffset.x / (width + gap)));
  };

  if (total === 1) {
    return (
      <Animated.View entering={FadeInDown} exiting={FadeOutDown} style={style}>
        <SessionCard card={resume.cards[0]!} label={RESUME_COPY.one} onOpen={resume.open} />
      </Animated.View>
    );
  }

  return (
    <Animated.View
      entering={FadeInDown}
      exiting={FadeOutDown}
      onLayout={onLayout}
      style={[{ gap: t.space[1] + t.space[1] / 2 }, style]}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={width + gap}
        decelerationRate="fast"
        disableIntervalMomentum
        onMomentumScrollEnd={onScrollEnd}
        contentContainerStyle={{ gap }}
      >
        {resume.cards.map((card, index) => (
          <View key={card.sessionId} style={{ width }}>
            <SessionCard
              card={card}
              label={RESUME_COPY.page(index + 1, total)}
              onOpen={resume.open}
            />
          </View>
        ))}
      </ScrollView>

      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.row, styles.dots, { gap: t.space[1] }]}
      >
        {resume.cards.map((card, index) => (
          <View
            key={card.sessionId}
            style={{
              width: index === current ? DOT * 2.5 : DOT,
              height: DOT,
              borderRadius: t.radius.pill,
              backgroundColor: index === current ? t.colors.accent : t.colors.borderStrong,
            }}
          />
        ))}
      </View>
    </Animated.View>
  );
};

export default ResumeChargingBar;

const styles = StyleSheet.create({
  card: { overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1 },
  dots: { justifyContent: 'center' },
});
