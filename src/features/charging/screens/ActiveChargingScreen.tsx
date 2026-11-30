import { RefreshControl, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { CircleCheck } from 'lucide-react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton, AppErrorState, AppSkeleton, AppText } from '@/shared/components';

import SessionAmountCard from '../components/SessionAmountCard';
import SessionFigure from '../components/SessionFigure';
import SessionHero from '../components/SessionHero';
import StopSheet from '../components/StopSheet';

import { useTheme } from '@/shared/theme';

import { brand } from '@/core/config';
import { formatPaise, formatRate } from '@/shared/utils/money';
import { riseIn } from '@/shared/utils/motion';

import { SESSION_COPY, STOP_COPY } from '../constants/charging.constants';
import { useActiveSession } from '../hooks/useActiveSession';
import { clockTime, elapsed, formatKwh, ringProgress } from '../utils/session';

type ActiveChargingScreenProps = {
  sessionId: string;
};

type Figure = { label: string; value: string | null; unit?: string };
type ShownFigure = Figure & { value: string };

const OVERLAP = 28;

// Station Details' layout for a live session: the ring is the hero on a brand wash, a rounded
// sheet rises over it with the station, the amount so far and the figures, and Stop (or Done)
// stays pinned at the bottom.
const ActiveChargingScreen = ({ sessionId }: ActiveChargingScreenProps) => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const live = useActiveSession(sessionId);
  const { session, stop } = live;
  const ringSize = Math.min(176, Math.round(width * 0.44));
  const battery = session?.batteryPercent ?? null;

  const figures: (Figure | null)[] = session
    ? [
        battery !== null
          ? { label: SESSION_COPY.energy, value: formatKwh(session.kwh), unit: 'kWh' }
          : null,
        {
          label: SESSION_COPY.power,
          value: session.powerKw !== null ? session.powerKw.toFixed(1) : null,
          unit: 'kW',
        },
        {
          label: SESSION_COPY.rate,
          value: session.ratePaise ? formatRate(session.ratePaise) : null,
          unit: '/kWh',
        },
        { label: SESSION_COPY.started, value: clockTime(session.startedAt, brand.locale) },
        {
          label: SESSION_COPY.startBattery,
          value: session.startSoc !== null ? `${session.startSoc}%` : null,
        },
        { label: SESSION_COPY.plug, value: session.portType },
      ]
    : [];
  const shown = figures.filter(
    (figure): figure is ShownFigure => figure !== null && figure.value !== null,
  );

  const sheet = () => {
    if (live.failed) {
      return (
        <AppErrorState
          title={SESSION_COPY.loadError}
          message={live.errorMessage}
          onRetry={live.retry}
          retryLabel={SESSION_COPY.retry}
        />
      );
    }
    if (!session) {
      return (
        <View testID="session-loading" style={{ gap: t.space[3] }}>
          <AppSkeleton height={t.space[6]} width="60%" radius={t.radius.control} />
          <AppSkeleton height={t.space[12] * 2} radius={t.radius.card} />
          <AppSkeleton height={t.space[12] * 2} radius={t.radius.card} />
        </View>
      );
    }

    return (
      <>
        <Animated.View
          entering={riseIn(0)}
          style={{ gap: t.space[1] / 2, marginBottom: t.space[1] }}
        >
          <AppText variant="title3" accessibilityRole="header" numberOfLines={2}>
            {session.stationName || SESSION_COPY.title}
          </AppText>
          <AppText variant="caption" tone="secondary" numberOfLines={1}>
            {[session.chargerName, session.portType].filter(Boolean).join(' · ')}
          </AppText>
        </Animated.View>

        <Animated.View entering={riseIn(1)}>
          <SessionAmountCard
            amount={formatPaise(session.spentPaise)}
            detail={SESSION_COPY.amountDetail(
              formatKwh(session.kwh),
              session.taxPercent ? String(session.taxPercent) : null,
            )}
            ended={!live.live}
          />
        </Animated.View>

        {!live.live ? (
          <Animated.View
            entering={riseIn(2)}
            accessibilityRole="alert"
            style={[
              styles.row,
              {
                gap: t.space[3],
                padding: t.space[3],
                borderRadius: t.radius.control,
                backgroundColor: t.colors.successSoft,
              },
            ]}
          >
            <CircleCheck
              color={t.colors.successText}
              size={t.icon.nav}
              strokeWidth={t.icon.stroke}
            />
            <View style={[styles.grow, { gap: t.space[1] / 2 }]}>
              <AppText
                variant="subhead"
                style={{ color: t.colors.successText, fontFamily: t.type.headline.fontFamily }}
              >
                {SESSION_COPY.completedTitle}
              </AppText>
              <AppText variant="caption" tone="secondary">
                {SESSION_COPY.completedBody}
              </AppText>
            </View>
          </Animated.View>
        ) : null}

        <Animated.View entering={riseIn(3)} style={[styles.grid, { gap: t.space[2] }]}>
          {shown.map(figure => (
            <SessionFigure
              key={figure.label}
              label={figure.label}
              value={figure.value}
              unit={figure.unit}
            />
          ))}
        </Animated.View>
      </>
    );
  };

  const footer = () => {
    if (!session) return null;
    if (!live.live) {
      // TODO(phase-6b): step 5 opens the Session Summary here.
      return <AppButton label={STOP_COPY.done} onPress={live.backToMap} fullWidth />;
    }
    if (stop.phase === 'slow') {
      return (
        <View style={{ gap: t.space[3] }}>
          <View
            accessibilityRole="alert"
            style={{
              gap: t.space[1],
              padding: t.space[3],
              borderRadius: t.radius.control,
              backgroundColor: t.colors.warningSoft,
            }}
          >
            <AppText
              variant="subhead"
              style={{ color: t.colors.warningText, fontFamily: t.type.headline.fontFamily }}
            >
              {STOP_COPY.slowTitle}
            </AppText>
            <AppText variant="caption" tone="secondary">
              {STOP_COPY.slowBody}
            </AppText>
          </View>
          <AppButton label={STOP_COPY.retry} onPress={stop.retry} fullWidth />
        </View>
      );
    }
    return (
      <View style={{ gap: t.space[2] }}>
        <AppButton
          label={stop.phase === 'stopping' ? STOP_COPY.stopping : STOP_COPY.stop}
          variant="dangerOutline"
          loading={stop.phase === 'stopping'}
          disabled={!stop.canStop}
          onPress={stop.ask}
          fullWidth
        />
        <AppText variant="caption" tone="tertiary" align="center">
          {live.connected ? SESSION_COPY.liveNote : SESSION_COPY.offlineNote}
        </AppText>
      </View>
    );
  };

  const footerContent = footer();
  const state = session ? (live.state ?? 'unknown') : null;

  return (
    <View style={[styles.flex, { backgroundColor: t.colors.bg }]}>
      <ScrollView
        testID="screen-scroll"
        style={styles.flex}
        contentContainerStyle={{ paddingBottom: t.space[8] }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={live.refreshing}
            onRefresh={live.refresh}
            tintColor={t.colors.accentText}
            colors={[t.colors.accentText]}
            progressBackgroundColor={t.colors.surfaceRaised}
            progressViewOffset={insets.top}
          />
        }
      >
        <SessionHero
          state={state}
          progress={session ? (live.live ? ringProgress(session) : 1) : 0}
          value={session ? (battery !== null ? `${battery}%` : formatKwh(session.kwh)) : '–'}
          valueLabel={
            !session ? '' : battery !== null ? SESSION_COPY.battery : SESSION_COPY.delivered
          }
          elapsed={elapsed(session?.startedAt ?? null, live.now)}
          target={session?.targetKwh ? SESSION_COPY.target(formatKwh(session.targetKwh)) : null}
          ringSize={ringSize}
          overlap={OVERLAP}
          onBack={live.goBack}
        />
        <View
          style={{
            gap: t.space[3],
            marginTop: -OVERLAP,
            paddingTop: t.space[5],
            paddingHorizontal: t.layout.screenPadding,
            borderTopLeftRadius: t.radius.sheet,
            borderTopRightRadius: t.radius.sheet,
            backgroundColor: t.colors.bg,
          }}
        >
          {sheet()}
        </View>
      </ScrollView>

      {footerContent ? (
        <View
          style={{
            paddingTop: t.space[3],
            paddingHorizontal: t.layout.screenPadding,
            paddingBottom: Math.max(insets.bottom, t.space[4]),
            borderTopWidth: t.layout.hairline,
            borderTopColor: t.colors.border,
            backgroundColor: t.colors.bg,
          }}
        >
          {footerContent}
        </View>
      ) : null}

      {session ? (
        <StopSheet
          open={stop.phase === 'confirm'}
          amount={formatPaise(session.spentPaise)}
          kwh={formatKwh(session.kwh)}
          onConfirm={stop.confirm}
          onClose={stop.cancel}
        />
      ) : null}
    </View>
  );
};

export default ActiveChargingScreen;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
});
