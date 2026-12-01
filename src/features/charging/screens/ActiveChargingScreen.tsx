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

import AutoChargeSheet from '../components/AutoChargeSheet';
import BentoTile from '../components/BentoTile';
import LiveValue from '../components/LiveValue';
import RadialBars from '../components/RadialBars';
import SessionTopBar from '../components/SessionTopBar';
import StopSheet from '../components/StopSheet';

import { useTheme } from '@/shared/theme';

import { brand } from '@/core/config';
import { formatPaise } from '@/shared/utils/money';
import { riseIn } from '@/shared/utils/motion';

import { AUTO_CHARGE_COPY, SESSION_COPY, STOP_COPY } from '../constants/charging.constants';
import { useActiveSession } from '../hooks/useActiveSession';
import { useAutoCharge } from '../hooks/useAutoCharge';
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
  fade?: boolean;
};
type ShownTile = Tile & { value: string };

const MAX_TILES = 6;
const RING_MIN = 160;
const RING_MAX = 230;

// Fills the screen with no scrolling: a circular bar with the charging percentage in the middle
// takes the spare height, centred; the session's values sit under it as compact cards, two to a
// row.
const ActiveChargingScreen = ({ sessionId }: ActiveChargingScreenProps) => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const live = useActiveSession(sessionId);
  const { session, stop } = live;
  const autoCharge = useAutoCharge(session, live.retry);
  const [heroHeight, setHeroHeight] = useState(0);
  const ring = Math.round(
    Math.max(RING_MIN, Math.min(RING_MAX, width * 0.5, heroHeight - t.space[4])),
  );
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
          },
          {
            icon: Zap,
            label: SESSION_COPY.energyConsumed,
            value: formatKwh(session.kwh),
            unit: 'kWh',
            note: view.metric === 'energy' ? view.caption : undefined,
          },
          {
            icon: Gauge,
            label: SESSION_COPY.powerOffered,
            value: kw(session.powerKw),
            unit: 'kW',
          },
          {
            icon: Timer,
            label: SESSION_COPY.elapsed,
            value: elapsed(session.startedAt, live.now),
            fade: false,
          },
          {
            icon: BatteryLow,
            label: SESSION_COPY.initialCharge,
            value: startSoc !== null ? `${startSoc}%` : null,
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
          style={[styles.center, styles.grow]}
        >
          <RadialBars
            progress={center.progress}
            size={ring}
            tone={live.live ? 'accent' : 'success'}
            live={live.live}
          >
            <View style={[styles.center, { gap: t.space[1] / 2 }]}>
              <LiveValue variant="display" numberOfLines={1} adjustsFontSizeToFit>
                {center.value}
              </LiveValue>
              <AppText variant="subhead" tone="secondary" tabular numberOfLines={1}>
                {center.caption}
              </AppText>
            </View>
          </RadialBars>
        </Animated.View>

        {rows.map((row, index) => (
          <Animated.View
            key={row.map(tile => tile.label).join()}
            entering={riseIn(2 + index)}
            style={[styles.row, styles.stretch, { gap: t.space[2] }]}
          >
            {row.map(tile => (
              <BentoTile
                key={tile.label}
                icon={tile.icon}
                label={tile.label}
                value={tile.value}
                unit={tile.unit}
                note={tile.note}
                fade={tile.fade}
                style={styles.grow}
              />
            ))}
            {row.length === 1 ? <View style={styles.grow} /> : null}
          </Animated.View>
        ))}
      </View>
    );
  };

  const autoChargeButton = autoCharge.available ? (
    <AppButton
      label={AUTO_CHARGE_COPY.button}
      icon={Zap}
      variant="secondary"
      onPress={autoCharge.show}
      fullWidth
    />
  ) : null;

  const footer = () => {
    if (!session) return null;
    if (!live.live) {
      return (
        <View style={{ gap: t.space[2] }}>
          {autoChargeButton}
          <AppButton label={STOP_COPY.done} onPress={live.done} fullWidth />
        </View>
      );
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
        {autoChargeButton}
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

      <AutoChargeSheet
        open={autoCharge.open}
        vehicles={autoCharge.vehicles}
        loading={autoCharge.loading}
        picked={autoCharge.picked}
        linking={autoCharge.linking}
        onPick={autoCharge.pick}
        onAddNew={autoCharge.addNew}
        onConfirm={autoCharge.confirm}
        onClose={autoCharge.close}
      />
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
