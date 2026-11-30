import { RefreshControl, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import {
  BatteryCharging,
  CircleCheck,
  Clock,
  IndianRupee,
  Timer,
  Wallet,
} from 'lucide-react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton, AppErrorState, AppSkeleton, AppText } from '@/shared/components';

import LiveValue from '../components/LiveValue';
import SessionCarVisual from '../components/SessionCarVisual';
import SessionDetails, { type SessionDetail } from '../components/SessionDetails';
import SessionStatsCard from '../components/SessionStatsCard';
import SessionTopBar from '../components/SessionTopBar';
import StopSheet from '../components/StopSheet';

import { useTheme } from '@/shared/theme';

import { brand } from '@/core/config';
import { formatPaise, formatRate } from '@/shared/utils/money';
import { riseIn } from '@/shared/utils/motion';

import { SESSION_COPY, STOP_COPY } from '../constants/charging.constants';
import { useActiveSession } from '../hooks/useActiveSession';
import { clockTime, elapsed, formatKwh, limitView, shownBattery } from '../utils/session';

type ActiveChargingScreenProps = {
  sessionId: string;
};

// The live session: the station on top, a ring showing progress toward the limit the driver
// chose (the metric large in the centre), the elapsed time, one stats card, a short details list,
// and Stop pinned at the bottom.
const ActiveChargingScreen = ({ sessionId }: ActiveChargingScreenProps) => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const live = useActiveSession(sessionId);
  const { session, stop } = live;
  const carWidth = Math.min(360, width - t.layout.screenPadding * 2);
  const pill = {
    height: t.space[8],
    paddingHorizontal: t.space[3],
    borderRadius: t.radius.pill,
    borderWidth: t.layout.hairline,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surfaceRaised,
  };

  const view = session ? limitView(session, live.limit) : null;
  const battery = shownBattery(session?.batteryPercent ?? null);
  const connector = live.limit?.connectorId
    ? SESSION_COPY.connector(live.limit.connectorId)
    : session?.portType;
  const subtitle = session ? [session.chargerName, connector].filter(Boolean).join(' · ') : null;

  const rows: (SessionDetail | null)[] = session
    ? [
        session.ratePaise
          ? {
              icon: IndianRupee,
              label: SESSION_COPY.rate,
              value: `${formatRate(session.ratePaise)}/kWh`,
            }
          : null,
        session.startedAt
          ? {
              icon: Clock,
              label: SESSION_COPY.started,
              value: clockTime(session.startedAt, brand.locale) ?? '',
            }
          : null,
        live.walletPaise !== null
          ? {
              icon: Wallet,
              label: SESSION_COPY.walletBalance,
              value: formatPaise(live.walletPaise),
            }
          : null,
      ]
    : [];
  const details = rows.filter((row): row is SessionDetail => row !== null);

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
    if (!session || !view) {
      return (
        <View
          testID="session-loading"
          style={[styles.center, { gap: t.space[4], paddingTop: t.space[6] }]}
        >
          <AppSkeleton width={carWidth} height={carWidth * 0.42} radius={t.radius.card} />
          <AppSkeleton height={t.space[12] * 2} radius={t.radius.card} />
          <AppSkeleton height={t.space[12] * 2} radius={t.radius.card} />
        </View>
      );
    }

    return (
      <>
        <Animated.View
          entering={riseIn(0)}
          style={[styles.hero, styles.center, { gap: t.space[3] }]}
        >
          <SessionCarVisual
            progress={battery !== null ? battery / 100 : view.progress}
            tone={live.live ? 'accent' : 'success'}
            live={live.live}
            width={carWidth}
          />

          <View style={[styles.center, { gap: t.space[1] / 2 }]}>
            <LiveValue
              variant="display"
              numberOfLines={1}
              adjustsFontSizeToFit
              accessibilityLiveRegion="polite"
            >
              {view.value}
            </LiveValue>
            <AppText variant="subhead" tone="secondary" tabular numberOfLines={1}>
              {view.caption}
            </AppText>
          </View>

          <View style={[styles.row, { gap: t.space[3] }]}>
            {battery !== null && view.metric !== 'battery' ? (
              <View style={[styles.row, pill, { gap: t.space[1] + t.space[1] / 2 }]}>
                <BatteryCharging
                  color={t.colors.accentText}
                  size={t.icon.meta}
                  strokeWidth={t.icon.stroke}
                />
                <AppText
                  variant="caption"
                  tabular
                  style={{ fontFamily: t.type.headline.fontFamily }}
                >
                  {SESSION_COPY.batteryLine(battery)}
                </AppText>
              </View>
            ) : null}
            <View style={[styles.row, pill, { gap: t.space[1] + t.space[1] / 2 }]}>
              <Timer color={t.colors.textTertiary} size={t.icon.meta} strokeWidth={t.icon.stroke} />
              <AppText
                variant="subhead"
                tabular
                accessibilityLabel={`${SESSION_COPY.elapsed}, ${elapsed(session.startedAt, live.now)}`}
                style={{ fontFamily: t.type.headline.fontFamily }}
              >
                {elapsed(session.startedAt, live.now)}
              </AppText>
            </View>
          </View>
        </Animated.View>

        {!live.live ? (
          <Animated.View
            entering={riseIn(1)}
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

        <Animated.View entering={riseIn(2)}>
          <SessionStatsCard
            stats={[
              { label: SESSION_COPY.energy, value: formatKwh(session.kwh), unit: 'kWh' },
              {
                label: SESSION_COPY.power,
                value: session.powerKw !== null ? session.powerKw.toFixed(1) : '–',
                unit: session.powerKw !== null ? 'kW' : undefined,
              },
              {
                label: SESSION_COPY.cost,
                value: formatPaise(session.spentPaise),
                note: session.taxPercent ? SESSION_COPY.gst(String(session.taxPercent)) : undefined,
              },
            ]}
          />
        </Animated.View>

        <Animated.View entering={riseIn(3)}>
          <SessionDetails rows={details} />
        </Animated.View>
      </>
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
        contentContainerStyle={[
          styles.grow,
          {
            gap: t.space[3],
            paddingHorizontal: t.layout.screenPadding,
            paddingBottom: t.space[4],
          },
        ]}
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
  grow: { flexGrow: 1 },
  // Takes the spare height, so the space sits around the ring, not above Stop.
  hero: { flexGrow: 1, paddingVertical: 8 },
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
});
