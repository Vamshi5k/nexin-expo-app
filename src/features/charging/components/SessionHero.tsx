import { StyleSheet, View } from 'react-native';

import { ChevronLeft, Target, Timer } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppFade, AppGlass, AppPressable, AppText } from '@/shared/components';

import ChargingRing from './ChargingRing';

import { useTheme } from '@/shared/theme';

import { SESSION_COPY } from '../constants/charging.constants';
import type { SessionState } from '../types/charging.types';

type SessionHeroProps = {
  state: SessionState | null;
  progress: number | null;
  value: string;
  valueLabel: string;
  elapsed: string;
  target: string | null;
  ringSize: number;
  // How far the page's rounded sheet rises over the bottom of the hero.
  overlap: number;
  onBack: () => void;
};

const WASH = 0.24;

// Station Details' hero, with the live ring in place of the photo: a brand wash under the status
// bar, glass back and status capsules floating on it, the ring and the timer in the middle.
const SessionHero = ({
  state,
  progress,
  value,
  valueLabel,
  elapsed,
  target,
  ringSize,
  overlap,
  onBack,
}: SessionHeroProps) => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const ended = state !== null && state !== 'active';
  const pill = {
    height: t.space[8] + t.space[1],
    paddingHorizontal: t.space[3],
    borderRadius: t.radius.pill,
    borderWidth: t.layout.hairline,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surfaceRaised,
  };
  const chip = state
    ? {
        active: { dot: t.colors.accent, label: SESSION_COPY.live },
        completed: { dot: t.colors.success, label: SESSION_COPY.completed },
        failed: { dot: t.colors.danger, label: SESSION_COPY.failed },
        unknown: { dot: t.colors.textTertiary, label: SESSION_COPY.unknown },
      }[state]
    : null;

  return (
    <View
      style={{
        paddingTop: insets.top + t.space[2],
        paddingBottom: overlap + t.space[6],
        backgroundColor: t.colors.bg,
      }}
    >
      <AppFade
        id="session-hero-wash"
        color={ended ? t.colors.success : t.colors.accent}
        from={WASH}
        to={0}
        top
      />

      <View style={[styles.row, { paddingHorizontal: t.layout.screenPadding }]}>
        <AppGlass radius={t.radius.pill} appearance="light">
          <AppPressable
            onPress={onBack}
            haptic="light"
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={[styles.center, { width: t.layout.minTouch, height: t.layout.minTouch }]}
          >
            <ChevronLeft
              color={t.colors.textPrimary}
              size={t.icon.nav}
              strokeWidth={t.icon.stroke}
            />
          </AppPressable>
        </AppGlass>
        <View style={styles.grow} />
        {chip ? (
          <AppGlass radius={t.radius.pill} appearance="light">
            <View
              accessible
              accessibilityLabel={chip.label}
              style={[
                styles.row,
                {
                  gap: t.space[2],
                  height: t.layout.minTouch,
                  paddingHorizontal: t.space[4],
                },
              ]}
            >
              <View
                style={{
                  width: t.space[2],
                  height: t.space[2],
                  borderRadius: t.radius.pill,
                  backgroundColor: chip.dot,
                  boxShadow: `0 0 6px ${chip.dot}`,
                }}
              />
              <AppText variant="subhead" style={{ fontFamily: t.type.headline.fontFamily }}>
                {chip.label}
              </AppText>
            </View>
          </AppGlass>
        ) : null}
      </View>

      <View style={[styles.center, { gap: t.space[4], paddingTop: t.space[4] }]}>
        <ChargingRing
          progress={progress}
          size={ringSize}
          tone={ended ? 'success' : 'accent'}
          track={t.colors.surfaceRaised}
        >
          <View style={[styles.center, { gap: t.space[1] / 2 }]}>
            <AppText variant="hero" tabular accessibilityLiveRegion="polite">
              {value}
            </AppText>
            <AppText variant="caption" tone="secondary">
              {valueLabel}
            </AppText>
          </View>
        </ChargingRing>

        <View style={[styles.row, { gap: t.space[2] }]}>
          <View style={[styles.row, pill, { gap: t.space[2] }]}>
            <Timer color={t.colors.accentText} size={t.icon.meta} strokeWidth={t.icon.stroke} />
            <AppText
              variant="subhead"
              tabular
              accessibilityLabel={`${SESSION_COPY.elapsed}, ${elapsed}`}
              style={{ fontFamily: t.type.headline.fontFamily }}
            >
              {elapsed}
            </AppText>
          </View>
          {target ? (
            <View style={[styles.row, pill, { gap: t.space[2] }]}>
              <Target color={t.colors.accentText} size={t.icon.meta} strokeWidth={t.icon.stroke} />
              <AppText variant="subhead" tone="secondary">
                {target}
              </AppText>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
};

export default SessionHero;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1 },
});
