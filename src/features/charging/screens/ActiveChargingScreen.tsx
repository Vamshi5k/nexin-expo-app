import { StyleSheet, View, useWindowDimensions } from 'react-native';

import {
  BatteryCharging,
  CircleCheck,
  Clock,
  Gauge,
  PlugZap,
  Tag,
  Timer,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';
import Animated from 'react-native-reanimated';

import {
  AppBackButton,
  AppButton,
  AppErrorState,
  AppScreen,
  AppSkeleton,
  AppText,
} from '@/shared/components';

import ChargingRing from '../components/ChargingRing';
import SessionStat from '../components/SessionStat';
import SessionStatusChip from '../components/SessionStatusChip';
import StopSheet from '../components/StopSheet';

import { useTheme } from '@/shared/theme';

import { brand } from '@/core/config';
import { formatPaise, formatRate } from '@/shared/utils/money';
import { riseIn } from '@/shared/utils/motion';

import { CHARGING_HREF, SESSION_COPY, STOP_COPY } from '../constants/charging.constants';
import { useActiveSession } from '../hooks/useActiveSession';
import { clockTime, elapsed, formatKwh, ringProgress } from '../utils/session';

type ActiveChargingScreenProps = {
  sessionId: string;
};

type Stat = { icon: LucideIcon; label: string; value: string | null };
type ShownStat = Stat & { value: string };

const ActiveChargingScreen = ({ sessionId }: ActiveChargingScreenProps) => {
  const t = useTheme();
  const { width } = useWindowDimensions();
  const live = useActiveSession(sessionId);
  const { session, stop } = live;
  const state = live.state ?? 'unknown';
  const ringSize = Math.min(240, Math.round(width * 0.58));

  const header = (
    <View style={[styles.row, { gap: t.space[3] }]}>
      <AppBackButton fallbackHref={CHARGING_HREF.map} />
      <View style={[styles.grow, { gap: t.space[1] / 2 }]}>
        <AppText variant="headline" numberOfLines={1} accessibilityRole="header">
          {session?.stationName || SESSION_COPY.title}
        </AppText>
        {session ? (
          <AppText variant="caption" tone="secondary" numberOfLines={1}>
            {[session.chargerName, session.portType].filter(Boolean).join(' · ')}
          </AppText>
        ) : null}
      </View>
      {session ? <SessionStatusChip state={state} /> : null}
    </View>
  );

  const body = () => {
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
          <AppSkeleton height={ringSize + t.space[12] * 2} radius={t.radius.card} />
          <AppSkeleton height={t.space[12] * 3} radius={t.radius.card} />
        </View>
      );
    }

    const battery = session.batteryPercent;
    const all: (Stat | null)[] = [
      battery !== null
        ? { icon: Zap, label: SESSION_COPY.energy, value: `${formatKwh(session.kwh)} kWh` }
        : null,
      {
        icon: Gauge,
        label: SESSION_COPY.power,
        value: session.powerKw !== null ? `${session.powerKw.toFixed(1)} kW` : null,
      },
      {
        icon: Tag,
        label: SESSION_COPY.rate,
        value: session.ratePaise ? `${formatRate(session.ratePaise)}/kWh` : null,
      },
      {
        icon: Clock,
        label: SESSION_COPY.started,
        value: clockTime(session.startedAt, brand.locale),
      },
      {
        icon: BatteryCharging,
        label: SESSION_COPY.startBattery,
        value: session.startSoc !== null ? `${session.startSoc}%` : null,
      },
      { icon: PlugZap, label: SESSION_COPY.plug, value: session.portType },
    ];
    const stats = all.filter((stat): stat is ShownStat => !!stat && stat.value !== null);

    return (
      <>
        <Animated.View
          entering={riseIn(1)}
          style={[
            styles.center,
            {
              gap: t.space[4],
              padding: t.space[5],
              borderRadius: t.radius.card,
              borderWidth: t.layout.hairline,
              borderColor: t.colors.borderStrong,
              backgroundColor: t.colors.surfaceRaised,
            },
          ]}
        >
          <ChargingRing
            progress={session.state === 'active' ? ringProgress(session) : 1}
            size={ringSize}
          >
            <View style={[styles.center, { gap: t.space[1] / 2 }]}>
              <AppText variant="hero" tabular accessibilityLiveRegion="polite">
                {battery !== null ? `${battery}%` : formatKwh(session.kwh)}
              </AppText>
              <AppText variant="caption" tone="secondary">
                {battery !== null ? SESSION_COPY.battery : SESSION_COPY.delivered}
              </AppText>
            </View>
          </ChargingRing>

          <View style={[styles.center, { gap: t.space[1] }]}>
            <View style={[styles.row, { gap: t.space[2] }]}>
              <Timer
                color={t.colors.textTertiary}
                size={t.icon.control}
                strokeWidth={t.icon.stroke}
              />
              <AppText
                variant="title3"
                tabular
                accessibilityLabel={`${SESSION_COPY.elapsed}, ${elapsed(session.startedAt, live.now)}`}
              >
                {elapsed(session.startedAt, live.now)}
              </AppText>
            </View>
            {session.targetKwh ? (
              <AppText variant="caption" tone="tertiary">
                {SESSION_COPY.target(formatKwh(session.targetKwh))}
              </AppText>
            ) : null}
          </View>

          <View
            style={[
              styles.row,
              styles.stretch,
              {
                paddingTop: t.space[4],
                borderTopWidth: t.layout.hairline,
                borderTopColor: t.colors.border,
              },
            ]}
          >
            <View style={styles.grow}>
              <AppText variant="subhead" style={{ fontFamily: t.type.headline.fontFamily }}>
                {SESSION_COPY.amountSoFar}
              </AppText>
              {session.taxPercent ? (
                <AppText variant="caption" tone="tertiary">
                  {SESSION_COPY.inclGst(String(session.taxPercent))}
                </AppText>
              ) : null}
            </View>
            <AppText variant="title2" tabular>
              {formatPaise(session.spentPaise)}
            </AppText>
          </View>
        </Animated.View>

        {!live.live ? (
          <Animated.View
            entering={riseIn(2)}
            accessibilityRole="alert"
            style={[
              styles.row,
              {
                gap: t.space[3],
                padding: t.space[4],
                borderRadius: t.radius.card,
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
          {stats.map(stat => (
            <SessionStat key={stat.label} icon={stat.icon} label={stat.label} value={stat.value} />
          ))}
        </Animated.View>
      </>
    );
  };

  const footer = () => {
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

  return (
    <AppScreen
      scroll
      refreshing={live.refreshing}
      onRefresh={live.refresh}
      header={header}
      contentStyle={{ gap: t.space[3], paddingTop: t.space[1] }}
      footer={session ? footer() : null}
    >
      {body()}
      {session ? (
        <StopSheet
          open={stop.phase === 'confirm'}
          amount={formatPaise(session.spentPaise)}
          kwh={formatKwh(session.kwh)}
          onConfirm={stop.confirm}
          onClose={stop.cancel}
        />
      ) : null}
    </AppScreen>
  );
};

export default ActiveChargingScreen;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1 },
  stretch: { alignSelf: 'stretch' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
});
