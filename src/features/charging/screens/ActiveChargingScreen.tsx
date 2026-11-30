import { useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from 'react-native';

import {
  Activity,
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

import BentoTile, { type TileTone } from '../components/BentoTile';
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
import {
  clockTime,
  elapsed,
  formatKwh,
  limitView,
  ringCenter,
  shownBattery,
} from '../utils/session';

type ActiveChargingScreenProps = {
  sessionId: string;
};

type Tile = {
  icon: LucideIcon;
  label: string;
  value: string | null;
  unit?: string;
  note?: string;
  tone: TileTone;
};
type ShownTile = Tile & { value: string };

const MAX_TILES = 6;
// Alternating widths make the grid read as bento rather than a table.
const ROW_FLEX: [number, number][] = [
  [1.35, 1],
  [1, 1.35],
];

// Fills the screen with no scrolling: one big circular bar with the charging percentage in the
// middle, then the session's values as gradient bento cards in rows that share the rest.
const ActiveChargingScreen = ({ sessionId }: ActiveChargingScreenProps) => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const live = useActiveSession(sessionId);
  const { session, stop } = live;
  const [heroHeight, setHeroHeight] = useState(0);
  const ring = Math.round(Math.max(120, Math.min(width * 0.62, heroHeight - t.space[4])));
  const onHeroLayout = (event: LayoutChangeEvent) => setHeroHeight(event.nativeEvent.layout.height);

  const view = session ? limitView(session, live.limit) : null;
  const center = session ? ringCenter(session, live.limit) : null;
  const startSoc = shownBattery(session?.startSoc ?? null);
  const connector = live.limit?.connectorId
    ? SESSION_COPY.connector(live.limit.connectorId)
    : session?.portType;
  const subtitle = session ? [session.chargerName, connector].filter(Boolean).join(' · ') : null;
  const kw = (n: number | null) => (n !== null ? n.toFixed(2) : null);
  const gst = session?.taxPercent ? SESSION_COPY.gst(String(session.taxPercent)) : undefined;

  const tiles: Tile[] =
    session && view
      ? [
          {
            icon: IndianRupee,
            label: SESSION_COPY.amount,
            value: formatPaise(session.spentPaise),
            note:
              [view.metric === 'amount' ? view.caption : null, gst].filter(Boolean).join(' · ') ||
              undefined,
            tone: 'accent' as const,
          },
          {
            icon: Zap,
            label: SESSION_COPY.energyConsumed,
            value: formatKwh(session.kwh),
            unit: 'kWh',
            note: view.metric === 'energy' ? view.caption : undefined,
            tone: 'success' as const,
          },
          {
            icon: Gauge,
            label: SESSION_COPY.powerOffered,
            value: kw(session.powerKw),
            unit: 'kW',
            tone: 'warning' as const,
          },
          {
            icon: Timer,
            label: SESSION_COPY.elapsed,
            value: elapsed(session.startedAt, live.now),
            tone: 'accent' as const,
          },
          {
            icon: BatteryLow,
            label: SESSION_COPY.initialCharge,
            value: startSoc !== null ? `${startSoc}%` : null,
            tone: 'success' as const,
          },
          {
            icon: Activity,
            label: SESSION_COPY.evDemand,
            value: kw(session.evDemandKw),
            unit: 'kW',
            tone: 'warning' as const,
          },
          {
            icon: Clock,
            label: SESSION_COPY.startedTime,
            value: clockTime(session.startedAt, brand.locale),
            tone: 'accent' as const,
          },
        ]
      : [];
  const shown = tiles.filter((tile): tile is ShownTile => tile.value !== null).slice(0, MAX_TILES);
  const rows: ShownTile[][] = [];
  for (let i = 0; i < shown.length; i += 2) rows.push(shown.slice(i, i + 2));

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
    if (!session || !center) {
      return (
        <View testID="session-loading" style={[styles.grow, { gap: t.space[2] }]}>
          <View style={[styles.grow, styles.center]}>
            <AppSkeleton width={width * 0.55} height={width * 0.55} radius={t.radius.pill} />
          </View>
          {[0, 1].map(i => (
            <View key={i} style={[styles.row, styles.grow, { gap: t.space[2] }]}>
              <AppSkeleton width={0} height={0} radius={t.radius.card} style={styles.grow} />
              <AppSkeleton width={0} height={0} radius={t.radius.card} style={styles.grow} />
            </View>
          ))}
        </View>
      );
    }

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
          onLayout={onHeroLayout}
          accessible
          accessibilityLabel={`${center.value}, ${center.caption}`}
          style={[styles.center, { flex: rows.length > 2 ? 1.2 : 1.5 }]}
        >
          <ProgressRing
            progress={center.progress}
            size={ring}
            tone={live.live ? 'accent' : 'success'}
          >
            <View style={[styles.center, { gap: t.space[1] / 2 }]}>
              <LiveValue variant="numeral" numberOfLines={1} adjustsFontSizeToFit>
                {center.value}
              </LiveValue>
              <AppText variant="subhead" tone="secondary" tabular numberOfLines={1}>
                {center.caption}
              </AppText>
            </View>
          </ProgressRing>
        </Animated.View>

        {rows.map((row, index) => {
          const flex = ROW_FLEX[index % ROW_FLEX.length];
          return (
            <Animated.View
              key={row.map(tile => tile.label).join()}
              entering={riseIn(2 + index)}
              style={[styles.row, styles.grow, styles.stretch, { gap: t.space[2] }]}
            >
              {row.map((tile, position) => (
                <BentoTile
                  key={tile.label}
                  icon={tile.icon}
                  label={tile.label}
                  value={tile.value}
                  unit={tile.unit}
                  note={tile.note}
                  tone={tile.tone}
                  emphasis={rows.length === 1 ? 'large' : rows.length === 2 ? 'medium' : 'regular'}
                  style={{ flex: row.length === 2 ? flex[position] : 1 }}
                />
              ))}
              {row.length === 1 ? <View style={styles.grow} /> : null}
            </Animated.View>
          );
        })}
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
        {body()}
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
  center: { alignItems: 'center', justifyContent: 'center' },
});
