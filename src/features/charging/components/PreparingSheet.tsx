import { StyleSheet, View } from 'react-native';

import { Wifi } from 'lucide-react-native';

import { AppButton, AppSheet, AppText } from '@/shared/components';

import PreparingVisual from './PreparingVisual';

import { useTheme } from '@/shared/theme';

import { PREPARING_COPY } from '../constants/charging.constants';
import { START_TIMEOUT_MS } from '../constants/protocol.constants';
import type { StartPhase } from '../hooks/useStartCharging';
import { clock } from '../utils/start';

type PreparingSheetProps = {
  phase: StartPhase;
  chargerLine: string;
  chargerId: string;
  error: string | null;
  secondsLeft: number;
  onRetry: () => void;
  onKeepWaiting: () => void;
  onClose: () => void;
};

type StepState = 'done' | 'active' | 'pending';

type StepsProps = {
  first: StepState;
  second: StepState;
};

// Two segments that fill as the start moves on, labels under them.
const Steps = ({ first, second }: StepsProps) => {
  const t = useTheme();
  const steps: [string, StepState][] = [
    [PREPARING_COPY.stepSent, first],
    [PREPARING_COPY.stepConfirm, second],
  ];
  const color = (state: StepState) =>
    state === 'done'
      ? t.colors.success
      : state === 'active'
        ? t.colors.accent
        : t.colors.surfaceSunken;

  return (
    <View style={[styles.row, { gap: t.space[2] }]}>
      {steps.map(([label, state]) => (
        <View
          key={label}
          style={[styles.grow, { gap: t.space[2] }]}
          accessible
          accessibilityLabel={`${label}, ${state}`}
        >
          <View style={{ height: 4, borderRadius: t.radius.pill, backgroundColor: color(state) }} />
          <AppText
            variant="caption"
            tone={state === 'pending' ? 'tertiary' : state === 'done' ? 'success' : 'primary'}
            numberOfLines={1}
          >
            {label}
          </AppText>
        </View>
      ))}
    </View>
  );
};

// Real progress only: "Request sent" fills when the server accepts the start, "Charger
// confirms" when StartTransaction arrives. Centred: the live visual, the words, then actions.
const PreparingSheet = ({
  phase,
  chargerLine,
  chargerId,
  error,
  secondsLeft,
  onRetry,
  onKeepWaiting,
  onClose,
}: PreparingSheetProps) => {
  const t = useTheme();
  const busy = phase === 'starting' || phase === 'waiting';

  const text = {
    idle: { title: '', body: '' },
    starting: { title: PREPARING_COPY.startingTitle, body: PREPARING_COPY.startingBody },
    waiting: { title: PREPARING_COPY.waitingTitle, body: PREPARING_COPY.waitingBody },
    started: { title: PREPARING_COPY.startedTitle, body: PREPARING_COPY.startedBody(chargerId) },
    failed: { title: PREPARING_COPY.failedTitle, body: error ?? '' },
    timeout: { title: PREPARING_COPY.timeoutTitle, body: PREPARING_COPY.timeoutBody },
  }[phase];

  return (
    <AppSheet open={phase !== 'idle'} onClose={onClose} dismissible={!busy}>
      <View
        style={[styles.center, { gap: t.space[4], paddingTop: t.space[2] }]}
        accessibilityLiveRegion="polite"
      >
        <PreparingVisual phase={phase} remaining={(secondsLeft * 1000) / START_TIMEOUT_MS} />

        <View style={[styles.center, { gap: t.space[1] }]}>
          <AppText variant="title3" align="center" accessibilityRole="header">
            {text.title}
          </AppText>
          {chargerLine ? (
            <AppText variant="caption" tone="secondary" align="center" tabular numberOfLines={1}>
              {chargerLine}
            </AppText>
          ) : null}
        </View>

        {phase === 'waiting' ? (
          <View
            style={{
              paddingHorizontal: t.space[3],
              paddingVertical: t.space[1],
              borderRadius: t.radius.pill,
              backgroundColor: t.colors.surfaceSunken,
            }}
          >
            <AppText variant="caption" tabular style={{ fontFamily: t.type.headline.fontFamily }}>
              {PREPARING_COPY.timeLeft(clock(secondsLeft))}
            </AppText>
          </View>
        ) : null}

        <AppText
          variant="callout"
          tone="secondary"
          align="center"
          style={{ paddingHorizontal: t.space[2] }}
        >
          {text.body}
        </AppText>
      </View>

      {busy ? (
        <View style={{ gap: t.space[4] }}>
          <Steps
            first={phase === 'waiting' ? 'done' : 'active'}
            second={phase === 'waiting' ? 'active' : 'pending'}
          />
          <View style={[styles.row, styles.centerRow, { gap: t.space[2] }]}>
            <Wifi color={t.colors.textTertiary} size={t.icon.meta} strokeWidth={t.icon.stroke} />
            <AppText variant="caption" tone="tertiary">
              {PREPARING_COPY.keepOpen}
            </AppText>
          </View>
        </View>
      ) : null}

      {phase === 'started' ? (
        <AppButton label={PREPARING_COPY.done} onPress={onClose} fullWidth />
      ) : null}
      {phase === 'failed' ? (
        <View style={{ gap: t.space[2] }}>
          <AppButton label={PREPARING_COPY.retry} onPress={onRetry} fullWidth />
          <AppButton label={PREPARING_COPY.close} variant="ghost" onPress={onClose} fullWidth />
        </View>
      ) : null}
      {phase === 'timeout' ? (
        <View style={{ gap: t.space[2] }}>
          <AppButton label={PREPARING_COPY.keepWaiting} onPress={onKeepWaiting} fullWidth />
          <AppButton label={PREPARING_COPY.close} variant="ghost" onPress={onClose} fullWidth />
        </View>
      ) : null}
    </AppSheet>
  );
};

export default PreparingSheet;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  centerRow: { justifyContent: 'center', alignItems: 'center' },
  center: { alignItems: 'center' },
  grow: { flex: 1 },
});
