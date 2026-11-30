import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { BatteryCharging, ChevronLeft, Gauge, Timer } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

import { AppPressable, AppText } from '@/shared/components';

import LiveValue from './LiveValue';

import { useTheme, withAlpha } from '@/shared/theme';
import { mix } from '@/shared/theme/color';

import { SESSION_COPY } from '../constants/charging.constants';
import type { SessionChip } from '../hooks/useActiveSession';

type SessionImmersiveHeroProps = {
  title: string;
  subtitle: string | null;
  chip: SessionChip | null;
  value: string | null;
  caption: string | null;
  percent: string | null;
  elapsed: string | null;
  power: string | null;
  battery: number | null;
  ended: boolean;
  // How far the page's sheet rises over the bottom of the hero.
  overlap: number;
  onBack: () => void;
  children?: ReactNode;
};

const GLOW = 0.32;

// The live session as a full-bleed hero: a deep gradient of the brand accent (success once
// ended) under the status bar, near-white type on it, and translucent solid capsules (no blur,
// so Android matches iOS). `children` is the car.
const SessionImmersiveHero = ({
  title,
  subtitle,
  chip,
  value,
  caption,
  percent,
  elapsed,
  power,
  battery,
  ended,
  overlap,
  onBack,
  children,
}: SessionImmersiveHeroProps) => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const base = ended ? t.colors.success : t.colors.accent;
  const ink = t.colors.neutral[50];
  const muted = withAlpha(ink, 0.72);
  const glass = withAlpha(ink, 0.14);
  const glassEdge = withAlpha(ink, 0.22);
  // Darkened toward the neutral ink, so near-white text reads in light and dark mode alike.
  const top = mix(base, t.colors.neutral[950], 0.62);
  const bottom = mix(base, t.colors.neutral[950], 0.38);
  const chipLabel = chip
    ? {
        charging: SESSION_COPY.live,
        reconnecting: SESSION_COPY.reconnecting,
        stopping: SESSION_COPY.stopping,
        completed: SESSION_COPY.completed,
        stopped: SESSION_COPY.failed,
      }[chip]
    : null;
  const dot =
    chip === 'charging' ? base : chip === 'completed' ? t.colors.success : t.colors.warning;
  const capsule = {
    borderRadius: t.radius.pill,
    borderWidth: t.layout.hairline,
    borderColor: glassEdge,
    backgroundColor: glass,
  };

  return (
    <View style={{ paddingTop: insets.top + t.space[1], paddingBottom: overlap + t.space[5] }}>
      <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <LinearGradient id="session-immersive" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={top} />
            <Stop offset="1" stopColor={bottom} />
          </LinearGradient>
          <RadialGradient id="session-immersive-glow" cx="50%" cy="72%" rx="55%" ry="32%">
            <Stop offset="0" stopColor={base} stopOpacity={GLOW} />
            <Stop offset="1" stopColor={base} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#session-immersive)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#session-immersive-glow)" />
      </Svg>

      <View style={[styles.row, { gap: t.space[3], paddingHorizontal: t.layout.screenPadding }]}>
        <AppPressable
          onPress={onBack}
          feedback="scale"
          haptic="light"
          accessibilityRole="button"
          accessibilityLabel="Back"
          style={[styles.center, capsule, { width: t.layout.minTouch, height: t.layout.minTouch }]}
        >
          <ChevronLeft color={ink} size={t.icon.nav} strokeWidth={t.icon.stroke} />
        </AppPressable>
        <View style={[styles.grow, { gap: t.space[1] / 2 }]}>
          <AppText
            variant="headline"
            numberOfLines={1}
            ellipsizeMode="tail"
            accessibilityRole="header"
            style={{ color: ink }}
          >
            {title}
          </AppText>
          {subtitle ? (
            <AppText variant="caption" numberOfLines={1} style={{ color: muted }}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
        {chipLabel ? (
          <View
            accessible
            accessibilityLabel={chipLabel}
            style={[
              styles.row,
              capsule,
              {
                gap: t.space[1] + t.space[1] / 2,
                paddingHorizontal: t.space[3],
                height: t.space[8],
              },
            ]}
          >
            <View
              style={{
                width: t.space[2],
                height: t.space[2],
                borderRadius: t.radius.pill,
                backgroundColor: dot,
                boxShadow: `0 0 8px ${dot}`,
              }}
            />
            <AppText
              variant="caption"
              style={{ color: ink, fontFamily: t.type.headline.fontFamily }}
            >
              {chipLabel}
            </AppText>
          </View>
        ) : null}
      </View>

      {value ? (
        <View style={[styles.center, { gap: t.space[1], paddingTop: t.space[6] }]}>
          <LiveValue variant="numeral" accessibilityLiveRegion="polite" style={{ color: ink }}>
            {value}
          </LiveValue>
          <View style={[styles.row, { gap: t.space[2] }]}>
            {caption ? (
              <AppText variant="subhead" tabular style={{ color: muted }}>
                {caption}
              </AppText>
            ) : null}
            {percent ? (
              <AppText
                variant="subhead"
                tabular
                style={{ color: ink, fontFamily: t.type.headline.fontFamily }}
              >
                {percent}
              </AppText>
            ) : null}
          </View>
        </View>
      ) : null}

      <View style={[styles.center, { paddingTop: t.space[4] }]}>{children}</View>

      {value ? (
        <View
          style={[
            styles.row,
            styles.centerRow,
            { gap: t.space[2], paddingTop: t.space[3], flexWrap: 'wrap' },
          ]}
        >
          {elapsed ? (
            <View
              style={[
                styles.row,
                capsule,
                {
                  gap: t.space[1] + t.space[1] / 2,
                  paddingHorizontal: t.space[3],
                  height: t.space[8],
                },
              ]}
            >
              <Timer color={muted} size={t.icon.meta} strokeWidth={t.icon.stroke} />
              <AppText
                variant="caption"
                tabular
                accessibilityLabel={`${SESSION_COPY.elapsed}, ${elapsed}`}
                style={{ color: ink, fontFamily: t.type.headline.fontFamily }}
              >
                {elapsed}
              </AppText>
            </View>
          ) : null}
          {power ? (
            <View
              accessible
              accessibilityLabel={`${SESSION_COPY.power}, ${power}`}
              style={[
                styles.row,
                capsule,
                {
                  gap: t.space[1] + t.space[1] / 2,
                  paddingHorizontal: t.space[3],
                  height: t.space[8],
                },
              ]}
            >
              <Gauge color={muted} size={t.icon.meta} strokeWidth={t.icon.stroke} />
              <AppText
                variant="caption"
                tabular
                style={{ color: ink, fontFamily: t.type.headline.fontFamily }}
              >
                {power}
              </AppText>
            </View>
          ) : null}
          {battery !== null ? (
            <View
              style={[
                styles.row,
                capsule,
                {
                  gap: t.space[1] + t.space[1] / 2,
                  paddingHorizontal: t.space[3],
                  height: t.space[8],
                },
              ]}
            >
              <BatteryCharging color={muted} size={t.icon.meta} strokeWidth={t.icon.stroke} />
              <AppText
                variant="caption"
                tabular
                style={{ color: ink, fontFamily: t.type.headline.fontFamily }}
              >
                {SESSION_COPY.batteryLine(battery)}
              </AppText>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
};

export default SessionImmersiveHero;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  centerRow: { justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1 },
});
