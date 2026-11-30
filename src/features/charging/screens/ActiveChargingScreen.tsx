import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import {
  Activity,
  BatteryCharging,
  BatteryLow,
  CircleCheck,
  Clock,
  Gauge,
  IndianRupee,
  Timer,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton, AppErrorState, AppSkeleton, AppText } from '@/shared/components';

import BentoTile from '../components/BentoTile';
import SessionTopBar from '../components/SessionTopBar';
import StopSheet from '../components/StopSheet';

import { useTheme, withAlpha } from '@/shared/theme';

import { brand } from '@/core/config';
import { formatPaise } from '@/shared/utils/money';
import { riseIn } from '@/shared/utils/motion';

import { SESSION_COPY, STOP_COPY } from '../constants/charging.constants';
import { useActiveSession } from '../hooks/useActiveSession';
import { clockTime, elapsed, formatKwh, limitView, shownBattery } from '../utils/session';

type ActiveChargingScreenProps = {
  sessionId: string;
};

type Small = { icon: LucideIcon; label: string; value: string | null; unit?: string };
type ShownSmall = Small & { value: string };

const BAR = 6;

// A bento grid of the old app's values: one wide tile for the main figure (progress toward the
// chosen limit, elapsed time), a tall Amount tile beside Energy consumed and Power offered, then
// small tiles for battery level, initial charge, EV demand and start time. Stop stays pinned.
const ActiveChargingScreen = ({ sessionId }: ActiveChargingScreenProps) => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const live = useActiveSession(sessionId);
  const { session, stop } = live;

  const view = session ? limitView(session, live.limit) : null;
  const battery = shownBattery(session?.batteryPercent ?? null);
  const startSoc = shownBattery(session?.startSoc ?? null);
  const connector = live.limit?.connectorId
    ? SESSION_COPY.connector(live.limit.connectorId)
    : session?.portType;
  const subtitle = session ? [session.chargerName, connector].filter(Boolean).join(' · ') : null;
  const kw = (n: number | null) => (n !== null ? n.toFixed(2) : null);

  const smalls: (Small | null)[] = session
    ? [
        view?.metric !== 'battery'
          ? {
              icon: BatteryCharging,
              label: SESSION_COPY.batteryLevel,
              value: battery !== null ? `${battery}%` : null,
            }
          : null,
        {
          icon: BatteryLow,
          label: SESSION_COPY.initialCharge,
          value: startSoc !== null ? `${startSoc}%` : null,
        },
        { icon: Activity, label: SESSION_COPY.evDemand, value: kw(session.evDemandKw), unit: 'kW' },
        {
          icon: Clock,
          label: SESSION_COPY.startedTime,
          value: clockTime(session.startedAt, brand.locale),
        },
      ]
    : [];
  const shownSmalls = smalls.filter(
    (tile): tile is ShownSmall => tile !== null && tile.value !== null,
  );

  const mainLabel = !view
    ? ''
    : view.metric === 'battery'
      ? SESSION_COPY.batteryLevel
      : view.metric === 'energy'
        ? SESSION_COPY.energyDelivered
        : SESSION_COPY.amountSoFar;

  const grid = () => {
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
    if (!session || !view) {
      return (
        <View testID="session-loading" style={{ gap: t.space[2] }}>
          <AppSkeleton height={t.space[12] * 3} radius={t.radius.card} />
          <View style={[styles.row, { gap: t.space[2] }]}>
            <AppSkeleton width="49%" height={t.space[12] * 3} radius={t.radius.card} />
            <AppSkeleton width="49%" height={t.space[12] * 3} radius={t.radius.card} />
          </View>
        </View>
      );
    }

    const time = elapsed(session.startedAt, live.now);

    return (
      <View style={{ gap: t.space[2] }}>
        {!live.live ? (
          <Animated.View
            entering={riseIn(0)}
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
              size={t.icon.control}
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

        {/* Wide: the main figure toward the chosen limit, and the elapsed time. */}
        <Animated.View entering={riseIn(1)}>
          <BentoTile
            icon={
              view.metric === 'battery'
                ? BatteryCharging
                : view.metric === 'energy'
                  ? Zap
                  : IndianRupee
            }
            label={mainLabel}
            value={view.value}
            size="large"
            tone="accent"
            accessibilityLabel={[
              `${mainLabel}, ${view.value}`,
              view.metric !== 'none'
                ? `${view.caption}, ${Math.round(view.progress * 100)}%`
                : null,
              `${SESSION_COPY.elapsed} ${time}`,
            ]
              .filter(Boolean)
              .join(', ')}
          >
            <View style={[styles.row, { gap: t.space[2] }]}>
              <AppText
                variant="subhead"
                tone="secondary"
                tabular
                style={styles.grow}
                numberOfLines={1}
              >
                {view.metric === 'none' ? '' : view.caption}
              </AppText>
              {view.metric !== 'none' ? (
                <AppText
                  variant="subhead"
                  tabular
                  style={{ fontFamily: t.type.headline.fontFamily }}
                >
                  {`${Math.round(view.progress * 100)}%`}
                </AppText>
              ) : null}
            </View>
            {view.metric !== 'none' ? (
              <View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={{
                  height: BAR,
                  borderRadius: t.radius.pill,
                  backgroundColor: withAlpha(t.colors.accent, 0.18),
                  overflow: 'hidden',
                }}
              >
                <View
                  style={{
                    width: `${Math.round(view.progress * 100)}%`,
                    height: BAR,
                    borderRadius: t.radius.pill,
                    backgroundColor: live.live ? t.colors.accent : t.colors.success,
                  }}
                />
              </View>
            ) : null}
            <View style={[styles.row, { gap: t.space[2], paddingTop: t.space[1] }]}>
              <Timer color={t.colors.textTertiary} size={t.icon.meta} strokeWidth={t.icon.stroke} />
              <AppText
                variant="subhead"
                tabular
                accessibilityLabel={`${SESSION_COPY.elapsed}, ${time}`}
                style={{ fontFamily: t.type.headline.fontFamily }}
              >
                {time}
              </AppText>
            </View>
          </BentoTile>
        </Animated.View>

        {/* Tall Amount beside Energy consumed over Power offered. */}
        <Animated.View
          entering={riseIn(2)}
          style={[styles.row, styles.stretch, { gap: t.space[2] }]}
        >
          <BentoTile
            icon={IndianRupee}
            label={SESSION_COPY.amount}
            value={formatPaise(session.spentPaise)}
            note={session.taxPercent ? SESSION_COPY.gst(String(session.taxPercent)) : undefined}
            style={styles.grow}
          />
          <View style={[styles.grow, { gap: t.space[2] }]}>
            <BentoTile
              icon={Zap}
              label={SESSION_COPY.energyConsumed}
              value={formatKwh(session.kwh)}
              unit="kWh"
            />
            <BentoTile
              icon={Gauge}
              label={SESSION_COPY.powerOffered}
              value={kw(session.powerKw) ?? '–'}
              unit={session.powerKw !== null ? 'kW' : undefined}
            />
          </View>
        </Animated.View>

        {shownSmalls.length ? (
          <Animated.View entering={riseIn(3)} style={[styles.wrap, { gap: t.space[2] }]}>
            {shownSmalls.map(tile => (
              <BentoTile
                key={tile.label}
                icon={tile.icon}
                label={tile.label}
                value={tile.value}
                unit={tile.unit}
                style={styles.half}
              />
            ))}
          </Animated.View>
        ) : null}
      </View>
    );
  };

  const footer = () => {
    if (!session) return null;
    if (!live.live) {
      return <AppButton label={STOP_COPY.done} onPress={live.done} fullWidth />;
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
          {live.connected ? SESSION_COPY.liveNote : SESSION_COPY.reconnectingNote}
        </AppText>
      </View>
    );
  };

  const footerContent = footer();

  return (
    <View style={[styles.flex, { backgroundColor: t.colors.bg, paddingTop: insets.top }]}>
      <View style={{ paddingHorizontal: t.layout.screenPadding, paddingVertical: t.space[2] }}>
        <SessionTopBar
          title={session?.stationName || SESSION_COPY.title}
          subtitle={subtitle}
          chip={session ? live.chip : null}
          onBack={live.goBack}
        />
      </View>

      <ScrollView
        testID="screen-scroll"
        style={styles.flex}
        contentContainerStyle={{
          paddingHorizontal: t.layout.screenPadding,
          paddingTop: t.space[2],
          paddingBottom: t.space[4],
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={live.refreshing}
            onRefresh={live.refresh}
            tintColor={t.colors.accentText}
            colors={[t.colors.accentText]}
            progressBackgroundColor={t.colors.surfaceRaised}
          />
        }
      >
        {grid()}
      </ScrollView>

      {footerContent ? (
        <View
          style={{
            paddingTop: t.space[3],
            paddingHorizontal: t.layout.screenPadding,
            paddingBottom: Math.max(insets.bottom, t.space[3]),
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
  grow: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  stretch: { alignItems: 'stretch' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  half: { flexBasis: '47%', flexGrow: 1 },
});
