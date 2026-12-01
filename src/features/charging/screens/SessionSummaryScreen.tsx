import { StyleSheet, View } from 'react-native';

import {
  BatteryCharging,
  CircleCheck,
  Clock,
  Download,
  Phone,
  Plug,
  Zap,
} from 'lucide-react-native';
import Animated from 'react-native-reanimated';

import {
  AppButton,
  AppEmptyState,
  AppErrorState,
  AppListGroup,
  AppListRow,
  AppPageHeader,
  AppScreen,
  AppSkeleton,
  AppText,
} from '@/shared/components';

import { useTheme } from '@/shared/theme';

import { formatPaise } from '@/shared/utils/money';
import { riseIn } from '@/shared/utils/motion';

import { CHARGING_HREF, SUMMARY_COPY } from '../constants/charging.constants';
import { useSessionSummary } from '../hooks/useSessionSummary';
import { batteryRange, formatKwh, sessionDuration } from '../utils/session';

type SessionSummaryScreenProps = {
  sessionId: string;
};

const HERO_ICON = 56;

// Charging Session Summary (BLUEPRINT C4): after a stop, what the session came to. Back and Go
// Back both go home, so the pre-charge screen underneath can't start the charge again.
const SessionSummaryScreen = ({ sessionId }: SessionSummaryScreenProps) => {
  const t = useTheme();
  const screen = useSessionSummary(sessionId);
  const { session } = screen;

  const header = (
    <AppPageHeader
      title={SUMMARY_COPY.title}
      fallbackHref={CHARGING_HREF.map}
      onBack={screen.goHome}
    />
  );

  if (!session || screen.running) {
    return (
      <AppScreen scroll wash contentStyle={{ gap: t.space[4], paddingTop: t.space[2] }}>
        {header}
        {screen.running ? (
          <AppEmptyState
            icon={Zap}
            title={SUMMARY_COPY.stillChargingTitle}
            description={SUMMARY_COPY.stillChargingBody}
            actionLabel={SUMMARY_COPY.viewLive}
            actionIcon={Zap}
            onAction={screen.viewLive}
          />
        ) : screen.failed ? (
          <AppErrorState
            title={SUMMARY_COPY.loadError}
            message={screen.errorMessage}
            onRetry={screen.retry}
            retryLabel={SUMMARY_COPY.retry}
          />
        ) : (
          <View testID="summary-loading" style={{ gap: t.space[3] }}>
            <AppSkeleton height={t.space[12] * 4} radius={t.radius.card} />
            <AppSkeleton height={t.space[12] * 5} radius={t.radius.card} />
          </View>
        )}
      </AppScreen>
    );
  }

  const completed = session.state === 'completed';
  const battery = session.isDc ? batteryRange(session) : null;

  return (
    <AppScreen
      scroll
      wash
      contentStyle={{ gap: t.space[4], paddingTop: t.space[2] }}
      footer={
        <View style={{ gap: t.space[2] }}>
          <AppButton label={SUMMARY_COPY.goBack} onPress={screen.goHome} fullWidth />
          {screen.canDownload ? (
            <AppButton
              label={screen.downloading ? SUMMARY_COPY.downloading : SUMMARY_COPY.downloadReceipt}
              icon={Download}
              variant="secondary"
              onPress={screen.download}
              loading={screen.downloading}
              fullWidth
            />
          ) : null}
        </View>
      }
    >
      {header}

      <Animated.View
        entering={riseIn(1)}
        style={[
          styles.center,
          {
            gap: t.space[3],
            padding: t.space[5],
            borderRadius: t.radius.card,
            borderWidth: t.layout.hairline,
            borderColor: t.colors.border,
            backgroundColor: t.colors.surfaceRaised,
          },
        ]}
      >
        <View
          style={[
            styles.center,
            {
              width: HERO_ICON,
              height: HERO_ICON,
              borderRadius: t.radius.pill,
              backgroundColor: completed ? t.colors.successSoft : t.colors.warningSoft,
            },
          ]}
        >
          <CircleCheck
            color={completed ? t.colors.successText : t.colors.warningText}
            size={t.icon.control + 8}
            strokeWidth={t.icon.stroke}
          />
        </View>

        <View style={[styles.center, { gap: t.space[1] }]}>
          <AppText variant="title3" accessibilityRole="header" align="center">
            {completed ? SUMMARY_COPY.completeTitle : SUMMARY_COPY.stoppedTitle}
          </AppText>
          <AppText variant="caption" tone="secondary" align="center" numberOfLines={2}>
            {SUMMARY_COPY.subtitle(session.stationName, session.chargerName, session.powerType)}
          </AppText>
        </View>

        <View
          accessible
          accessibilityLabel={`${SUMMARY_COPY.totalPaid}, ${formatPaise(session.paidPaise ?? session.spentPaise)}`}
          style={[
            styles.center,
            styles.stretch,
            {
              gap: t.space[1] / 2,
              paddingVertical: t.space[3],
              borderRadius: t.radius.control,
              backgroundColor: t.colors.accentSoft,
            },
          ]}
        >
          <AppText variant="caption" tone="secondary">
            {SUMMARY_COPY.totalPaid}
          </AppText>
          <AppText variant="title1" tabular>
            {formatPaise(session.paidPaise ?? session.spentPaise)}
          </AppText>
        </View>
      </Animated.View>

      <Animated.View entering={riseIn(2)}>
        <AppListGroup title={SUMMARY_COPY.details}>
          <AppListRow
            icon={Clock}
            title={SUMMARY_COPY.duration}
            value={sessionDuration(session.startedAt, session.endedAt) ?? '—'}
          />
          <AppListRow
            icon={Zap}
            title={SUMMARY_COPY.energyUsed}
            value={`${formatKwh(session.kwh)} kWh`}
          />
          {battery ? (
            <AppListRow
              icon={BatteryCharging}
              title={SUMMARY_COPY.battery}
              value={SUMMARY_COPY.batteryRange(battery.start, battery.end)}
            />
          ) : null}
          {session.portType ? (
            <AppListRow icon={Plug} title={SUMMARY_COPY.connector} value={session.portType} />
          ) : null}
          {session.helpNumber ? (
            <AppListRow
              icon={Phone}
              title={SUMMARY_COPY.support}
              value={session.helpNumber}
              onPress={screen.call}
              chevron
            />
          ) : (
            <AppListRow
              icon={Phone}
              title={SUMMARY_COPY.support}
              value={SUMMARY_COPY.notAvailable}
            />
          )}
        </AppListGroup>
      </Animated.View>
    </AppScreen>
  );
};

export default SessionSummaryScreen;

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  stretch: {
    alignSelf: 'stretch',
  },
});
