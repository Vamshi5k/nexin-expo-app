import { RefreshControl, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { CircleCheck, Clock, Wallet } from 'lucide-react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton, AppErrorState, AppSkeleton, AppText } from '@/shared/components';

import SessionCarVisual from '../components/SessionCarVisual';
import SessionDetails, { type SessionDetail } from '../components/SessionDetails';
import SessionImmersiveHero from '../components/SessionImmersiveHero';
import SessionStatsCard from '../components/SessionStatsCard';
import StopSheet from '../components/StopSheet';

import { useTheme } from '@/shared/theme';

import { brand } from '@/core/config';
import { formatPaise, formatRate } from '@/shared/utils/money';
import { riseIn } from '@/shared/utils/motion';

import { SESSION_COPY, STOP_COPY } from '../constants/charging.constants';
import { useActiveSession } from '../hooks/useActiveSession';
import { useLightStatusBar } from '../hooks/useLightStatusBar';
import { clockTime, elapsed, formatKwh, limitView, shownBattery } from '../utils/session';

type ActiveChargingScreenProps = {
  sessionId: string;
};

const OVERLAP = 24;

// Immersive: a full-bleed hero in a deep brand gradient with the live number, the car and the
// time / power / battery capsules; a rounded sheet rises over it with the cost, the details and
// Stop pinned at the bottom.
const ActiveChargingScreen = ({ sessionId }: ActiveChargingScreenProps) => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  useLightStatusBar();
  const live = useActiveSession(sessionId);
  const { session, stop } = live;
  const carWidth = Math.min(340, width - t.layout.screenPadding * 2);

  const view = session ? limitView(session, live.limit) : null;
  const battery = shownBattery(session?.batteryPercent ?? null);
  const connector = live.limit?.connectorId
    ? SESSION_COPY.connector(live.limit.connectorId)
    : session?.portType;
  const subtitle = session ? [session.chargerName, connector].filter(Boolean).join(' · ') : null;
  const power = session && session.powerKw !== null ? `${session.powerKw.toFixed(1)} kW` : null;

  const rows: (SessionDetail | null)[] = session
    ? [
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
          <AppSkeleton height={t.space[12] * 2} radius={t.radius.card} />
          <AppSkeleton height={t.space[12] * 2} radius={t.radius.card} />
        </View>
      );
    }

    return (
      <>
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

        <Animated.View entering={riseIn(1)}>
          <SessionStatsCard
            stats={[
              { label: SESSION_COPY.energy, value: formatKwh(session.kwh), unit: 'kWh' },
              {
                label: SESSION_COPY.cost,
                value: formatPaise(session.spentPaise),
                note: session.taxPercent ? SESSION_COPY.gst(String(session.taxPercent)) : undefined,
              },
              {
                label: SESSION_COPY.rate,
                value: session.ratePaise ? formatRate(session.ratePaise) : '–',
                unit: session.ratePaise ? '/kWh' : undefined,
              },
            ]}
          />
        </Animated.View>

        <Animated.View entering={riseIn(2)}>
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
    <View style={[styles.flex, { backgroundColor: t.colors.bg }]}>
      <ScrollView
        testID="screen-scroll"
        style={styles.flex}
        contentContainerStyle={styles.grow}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={live.refreshing}
            onRefresh={live.refresh}
            tintColor={t.colors.neutral[50]}
            colors={[t.colors.accentText]}
            progressBackgroundColor={t.colors.surfaceRaised}
            progressViewOffset={insets.top}
          />
        }
      >
        <SessionImmersiveHero
          title={session?.stationName || SESSION_COPY.title}
          subtitle={subtitle}
          chip={session ? live.chip : null}
          value={view?.value ?? null}
          caption={view?.caption ?? null}
          percent={view && view.metric !== 'none' ? `${Math.round(view.progress * 100)}%` : null}
          elapsed={session ? elapsed(session.startedAt, live.now) : null}
          power={power}
          battery={view?.metric === 'battery' ? null : battery}
          ended={!!session && !live.live}
          overlap={OVERLAP}
          onBack={live.goBack}
        >
          <SessionCarVisual
            progress={battery !== null ? battery / 100 : (view?.progress ?? 0)}
            tone={session && !live.live ? 'success' : 'accent'}
            live={live.live}
            width={carWidth}
          />
        </SessionImmersiveHero>

        <View
          style={[
            styles.grow,
            {
              gap: t.space[3],
              marginTop: -OVERLAP,
              paddingTop: t.space[5],
              paddingHorizontal: t.layout.screenPadding,
              paddingBottom: t.space[4],
              borderTopLeftRadius: t.radius.sheet,
              borderTopRightRadius: t.radius.sheet,
              backgroundColor: t.colors.bg,
            },
          ]}
        >
          {sheet()}
        </View>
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
  row: { flexDirection: 'row', alignItems: 'center' },
});
