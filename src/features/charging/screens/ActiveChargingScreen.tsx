import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';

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
import LiveValue from '../components/LiveValue';
import ProgressRing from '../components/ProgressRing';
import SessionTopBar from '../components/SessionTopBar';
import StopSheet from '../components/StopSheet';

import { useTheme } from '@/shared/theme';

import { brand } from '@/core/config';
import { formatPaise } from '@/shared/utils/money';
import { riseIn } from '@/shared/utils/motion';

import { SESSION_COPY, STOP_COPY } from '../constants/charging.constants';
import { useActiveSession } from '../hooks/useActiveSession';
import { clockTime, elapsed, formatKwh, limitView, shownBattery } from '../utils/session';

type ActiveChargingScreenProps = {
  sessionId: string;
};

type Tile = {
  icon: LucideIcon;
  label: string;
  value: string | null;
  unit?: string;
  note?: string;
  bar?: number | null;
};
type ShownTile = Tile & { value: string };

const RING_MIN = 88;
const RING_MAX = 168;
const RING_MAX_STACKED = 220;
// Above this card height the ring stacks over the figures, centred.
const STACK_AT = 320;
// The main card's share of the height, by rows of tiles: fewer tiles, bigger card.
const MAIN_FLEX = [1, 1.8, 1.4, 1.1];

// Fills the screen with no scrolling: the main card (a circular bar toward the chosen limit, the
// figure, the elapsed time) takes the larger share of the height and sizes its ring to it; the
// old app's values sit in rows of two equal tiles that share the rest. Nothing repeats the main
// figure, and tiles without data are left out.
const ActiveChargingScreen = ({ sessionId }: ActiveChargingScreenProps) => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const live = useActiveSession(sessionId);
  const { session, stop } = live;
  const [cardHeight, setCardHeight] = useState(0);
  const stacked = cardHeight > STACK_AT;
  const ring = Math.round(
    stacked
      ? Math.min(RING_MAX_STACKED, cardHeight * 0.5)
      : Math.min(RING_MAX, Math.max(RING_MIN, cardHeight - t.space[4] * 2)),
  );
  const onCardLayout = (event: LayoutChangeEvent) => setCardHeight(event.nativeEvent.layout.height);

  const view = session ? limitView(session, live.limit) : null;
  const battery = shownBattery(session?.batteryPercent ?? null);
  const startSoc = shownBattery(session?.startSoc ?? null);
  const connector = live.limit?.connectorId
    ? SESSION_COPY.connector(live.limit.connectorId)
    : session?.portType;
  const subtitle = session ? [session.chargerName, connector].filter(Boolean).join(' · ') : null;
  const kw = (n: number | null) => (n !== null ? n.toFixed(2) : null);
  const gst = session?.taxPercent ? SESSION_COPY.gst(String(session.taxPercent)) : undefined;
  const amountIsMain = view?.metric === 'amount' || view?.metric === 'none';

  const tiles: (Tile | null)[] =
    session && view
      ? [
          amountIsMain
            ? null
            : {
                icon: IndianRupee,
                label: SESSION_COPY.amount,
                value: formatPaise(session.spentPaise),
                note: gst,
              },
          view.metric === 'energy'
            ? null
            : {
                icon: Zap,
                label: SESSION_COPY.energyConsumed,
                value: formatKwh(session.kwh),
                unit: 'kWh',
                bar: session.targetKwh ? session.kwh / session.targetKwh : null,
              },
          { icon: Gauge, label: SESSION_COPY.powerOffered, value: kw(session.powerKw), unit: 'kW' },
          view.metric === 'battery'
            ? null
            : {
                icon: BatteryCharging,
                label: SESSION_COPY.batteryLevel,
                value: battery !== null ? `${battery}%` : null,
                bar: battery !== null ? battery / 100 : null,
              },
          {
            icon: BatteryLow,
            label: SESSION_COPY.initialCharge,
            value: startSoc !== null ? `${startSoc}%` : null,
            bar: startSoc !== null ? startSoc / 100 : null,
          },
          {
            icon: Activity,
            label: SESSION_COPY.evDemand,
            value: kw(session.evDemandKw),
            unit: 'kW',
          },
          {
            icon: Clock,
            label: SESSION_COPY.startedTime,
            value: clockTime(session.startedAt, brand.locale),
          },
        ]
      : [];
  const shown = tiles.filter((tile): tile is ShownTile => tile !== null && tile.value !== null);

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
        <View testID="session-loading" style={[styles.grow, { gap: t.space[2] }]}>
          <AppSkeleton height={0} radius={t.radius.card} style={{ flex: 1.3 }} />
          {[0, 1].map(i => (
            <View key={i} style={[styles.row, styles.grow, { gap: t.space[2] }]}>
              <AppSkeleton width={0} height={0} radius={t.radius.card} style={styles.grow} />
              <AppSkeleton width={0} height={0} radius={t.radius.card} style={styles.grow} />
            </View>
          ))}
        </View>
      );
    }

    const time = elapsed(session.startedAt, live.now);
    const pct = `${Math.round(view.progress * 100)}%`;
    const hasLimit = view.metric !== 'none';

    const rows: ShownTile[][] = [];
    for (let i = 0; i < shown.length; i += 2) rows.push(shown.slice(i, i + 2));

    return (
      <View style={[styles.grow, { gap: t.space[2] }]}>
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

        <Animated.View
          entering={riseIn(1)}
          onLayout={onCardLayout}
          accessible
          accessibilityLabel={[
            `${mainLabel}, ${view.value}`,
            hasLimit ? `${view.caption}, ${pct}` : null,
            amountIsMain ? gst : null,
            `${SESSION_COPY.elapsed} ${time}`,
          ]
            .filter(Boolean)
            .join(', ')}
          style={[
            stacked ? styles.stack : styles.row,
            {
              flex: MAIN_FLEX[Math.min(rows.length, MAIN_FLEX.length - 1)],
              gap: stacked ? t.space[3] : t.space[4],
              padding: t.space[4],
              borderRadius: t.radius.card,
              backgroundColor: t.colors.accentSoft,
            },
          ]}
        >
          <ProgressRing
            progress={view.progress}
            size={ring}
            tone={live.live ? 'accent' : 'success'}
          >
            {hasLimit ? (
              <LiveValue variant={stacked ? 'title1' : 'title3'}>{pct}</LiveValue>
            ) : (
              <IndianRupee
                color={t.colors.accentText}
                size={t.icon.nav}
                strokeWidth={t.icon.stroke}
              />
            )}
          </ProgressRing>

          <View style={[stacked ? styles.centered : styles.grow, { gap: t.space[1] }]}>
            <AppText variant="caption" tone="secondary" numberOfLines={1}>
              {mainLabel}
            </AppText>
            <LiveValue variant="display" numberOfLines={1} adjustsFontSizeToFit>
              {view.value}
            </LiveValue>
            {hasLimit ? (
              <AppText variant="subhead" tone="secondary" tabular numberOfLines={1}>
                {view.caption}
              </AppText>
            ) : null}
            {amountIsMain && gst ? (
              <AppText variant="caption" tone="tertiary" numberOfLines={1}>
                {gst}
              </AppText>
            ) : null}
            <View
              style={[styles.row, { gap: t.space[1] + t.space[1] / 2, paddingTop: t.space[1] }]}
            >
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
          </View>
        </Animated.View>

        {rows.map((row, index) => (
          <Animated.View
            key={row.map(tile => tile.label).join()}
            entering={riseIn(2 + index)}
            style={[styles.row, styles.grow, styles.stretch, { gap: t.space[2] }]}
          >
            {row.map(tile => (
              <BentoTile
                key={tile.label}
                icon={tile.icon}
                label={tile.label}
                value={tile.value}
                unit={tile.unit}
                note={tile.note}
                bar={tile.bar}
                emphasis={rows.length === 1 ? 'large' : rows.length === 2 ? 'medium' : 'regular'}
                style={styles.grow}
              />
            ))}
            {/* A lone tile keeps half the width. */}
            {row.length === 1 ? <View style={styles.grow} /> : null}
          </Animated.View>
        ))}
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
        // The content fits the screen, so it doesn't scroll; pulling down still refreshes.
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: t.layout.screenPadding,
          paddingTop: t.space[1],
          paddingBottom: t.space[3],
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
  stack: { alignItems: 'center', justifyContent: 'center' },
  centered: { alignItems: 'center' },
});
