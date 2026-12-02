import { StyleSheet, View, useWindowDimensions } from 'react-native';

import {
  BatteryCharging,
  CircleCheck,
  Clock,
  Download,
  Phone,
  Plug,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';
import Animated from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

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

import BentoTile from '../components/BentoTile';
import RadialBars from '../components/RadialBars';

import { useTheme } from '@/shared/theme';

import { formatPaise, formatRate } from '@/shared/utils/money';
import { riseIn } from '@/shared/utils/motion';

import { CHARGING_HREF, SUMMARY_COPY } from '../constants/charging.constants';
import { useSessionSummary } from '../hooks/useSessionSummary';
import { batteryRange, formatKwh, sessionDuration } from '../utils/session';

type SessionSummaryScreenProps = {
  sessionId: string;
};

type Tile = {
  icon: LucideIcon;
  label: string;
  value: string;
  unit?: string;
};

const RING_MAX = 200;
const GLOW = 0.16;

// Charging Session Summary (BLUEPRINT C4): after a stop, what the session came to. Back and Go
// Back both go home, so the pre-charge screen underneath can't start the charge again.
const SessionSummaryScreen = ({ sessionId }: SessionSummaryScreenProps) => {
  const t = useTheme();
  const { width } = useWindowDimensions();
  const screen = useSessionSummary(sessionId);
  const { session } = screen;
  const ring = Math.round(Math.min(RING_MAX, width * 0.48));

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
          <View testID="summary-loading" style={[styles.center, { gap: t.space[3] }]}>
            <AppSkeleton width={ring} height={ring} radius={t.radius.pill} />
            <AppSkeleton height={t.space[12] * 2} radius={t.radius.card} />
            <AppSkeleton height={t.space[12] * 3} radius={t.radius.card} />
          </View>
        )}
      </AppScreen>
    );
  }

  const completed = session.state === 'completed';
  const battery = session.isDc ? batteryRange(session) : null;
  const paid = formatPaise(session.paidPaise ?? session.spentPaise);
  const glow = completed ? t.colors.success : t.colors.warning;
  const notes = [
    session.ratePaise ? SUMMARY_COPY.rate(formatRate(session.ratePaise)) : null,
    session.taxPercent ? SUMMARY_COPY.gst(String(session.taxPercent)) : null,
  ].filter((note): note is string => note !== null);

  const tiles: Tile[] = [
    { icon: Zap, label: SUMMARY_COPY.energyUsed, value: formatKwh(session.kwh), unit: 'kWh' },
    {
      icon: Clock,
      label: SUMMARY_COPY.duration,
      value: sessionDuration(session.startedAt, session.endedAt) ?? '—',
    },
  ];
  if (battery) {
    tiles.push({
      icon: BatteryCharging,
      label: SUMMARY_COPY.battery,
      value: SUMMARY_COPY.batteryRange(battery.start, battery.end),
    });
  }
  if (session.portType) {
    tiles.push({ icon: Plug, label: SUMMARY_COPY.connector, value: session.portType });
  }

  const rows: Tile[][] = [];
  for (let i = 0; i < tiles.length; i += 2) rows.push(tiles.slice(i, i + 2));

  return (
    <AppScreen
      scroll
      wash
      contentStyle={{ gap: t.space[3], paddingTop: t.space[2] }}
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
        style={[styles.center, { gap: t.space[3], paddingVertical: t.space[2] }]}
      >
        <RadialBars
          progress={battery ? battery.end / 100 : 1}
          size={ring}
          tone={completed ? 'success' : 'accent'}
        >
          {battery ? (
            <View style={[styles.center, { gap: t.space[1] / 2 }]}>
              <AppText variant="display" tabular numberOfLines={1} adjustsFontSizeToFit>
                {`${battery.end}%`}
              </AppText>
              <AppText variant="caption" tone="secondary">
                {SUMMARY_COPY.battery}
              </AppText>
            </View>
          ) : (
            <CircleCheck
              color={completed ? t.colors.successText : t.colors.warningText}
              size={ring * 0.28}
              strokeWidth={t.icon.stroke}
            />
          )}
        </RadialBars>

        <View style={[styles.center, { gap: t.space[1] }]}>
          <AppText variant="title3" accessibilityRole="header" align="center">
            {completed ? SUMMARY_COPY.completeTitle : SUMMARY_COPY.stoppedTitle}
          </AppText>
          <AppText variant="caption" tone="secondary" align="center" numberOfLines={2}>
            {SUMMARY_COPY.subtitle(session.stationName, session.chargerName, session.powerType)}
          </AppText>
        </View>
      </Animated.View>

      <Animated.View
        entering={riseIn(2)}
        accessible
        accessibilityLabel={`${SUMMARY_COPY.totalPaid}, ${paid}`}
        style={[
          styles.row,
          styles.clip,
          {
            gap: t.space[3],
            paddingHorizontal: t.space[4],
            paddingVertical: t.space[4],
            borderRadius: t.radius.card,
            borderWidth: t.layout.hairline,
            borderColor: t.colors.border,
            backgroundColor: t.colors.surfaceRaised,
          },
        ]}
      >
        <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
          <Defs>
            <RadialGradient id="paid-glow" cx="100%" cy="0%" rx="70%" ry="100%">
              <Stop offset="0" stopColor={glow} stopOpacity={GLOW} />
              <Stop offset="1" stopColor={glow} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#paid-glow)" />
        </Svg>

        <View style={[styles.grow, { gap: t.space[1] / 2 }]}>
          <AppText variant="caption" tone="secondary" style={styles.overline}>
            {SUMMARY_COPY.totalPaid}
          </AppText>
          <AppText variant="title1" tabular numberOfLines={1} adjustsFontSizeToFit>
            {paid}
          </AppText>
        </View>
        {notes.length ? (
          <View style={[styles.end, { gap: t.space[1] / 2 }]}>
            {notes.map(note => (
              <AppText key={note} variant="caption" tone="tertiary" tabular numberOfLines={1}>
                {note}
              </AppText>
            ))}
          </View>
        ) : null}
      </Animated.View>

      {rows.map((row, index) => (
        <Animated.View
          key={row.map(tile => tile.label).join()}
          entering={riseIn(3 + index)}
          style={[styles.row, styles.stretch, { gap: t.space[2] }]}
        >
          {row.map(tile => (
            <BentoTile
              key={tile.label}
              icon={tile.icon}
              label={tile.label}
              value={tile.value}
              unit={tile.unit}
              fade={false}
              style={styles.grow}
            />
          ))}
          {row.length === 1 ? <View style={styles.grow} /> : null}
        </Animated.View>
      ))}

      <Animated.View entering={riseIn(3 + rows.length)}>
        <AppListGroup>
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stretch: {
    alignItems: 'stretch',
  },
  end: {
    alignItems: 'flex-end',
  },
  grow: {
    flex: 1,
  },
  clip: {
    overflow: 'hidden',
  },
  overline: {
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
});
