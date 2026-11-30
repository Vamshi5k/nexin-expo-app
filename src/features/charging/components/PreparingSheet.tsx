import { ActivityIndicator, StyleSheet, View } from 'react-native';

import {
  Check,
  CircleAlert,
  CircleCheck,
  Clock,
  Wifi,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';

import { AppButton, AppSheet, AppText } from '@/shared/components';

import { useTheme } from '@/shared/theme';

import { PREPARING_COPY } from '../constants/charging.constants';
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

type StepProps = {
  label: string;
  state: 'done' | 'active' | 'pending';
};

const Step = ({ label, state }: StepProps) => {
  const t = useTheme();
  const dot = t.space[6];

  return (
    <View style={[styles.row, { gap: t.space[3] }]}>
      <View
        style={[
          styles.center,
          {
            width: dot,
            height: dot,
            borderRadius: t.radius.pill,
            backgroundColor: state === 'done' ? t.colors.successSoft : t.colors.surfaceSunken,
          },
        ]}
      >
        {state === 'done' ? (
          <Check color={t.colors.successText} size={t.icon.meta} strokeWidth={2} />
        ) : state === 'active' ? (
          <ActivityIndicator size="small" color={t.colors.accentText} />
        ) : null}
      </View>
      <AppText
        variant="subhead"
        tone={state === 'pending' ? 'tertiary' : 'primary'}
        style={styles.grow}
      >
        {label}
      </AppText>
    </View>
  );
};

type Look = {
  icon: LucideIcon;
  bg: 'accentSoft' | 'successSoft' | 'dangerSoft' | 'warningSoft';
  fg: 'accentText' | 'successText' | 'dangerText' | 'warningText';
};

const LOOK: Record<Exclude<StartPhase, 'idle'>, Look> = {
  starting: { icon: Zap, bg: 'accentSoft', fg: 'accentText' },
  waiting: { icon: Zap, bg: 'accentSoft', fg: 'accentText' },
  started: { icon: CircleCheck, bg: 'successSoft', fg: 'successText' },
  failed: { icon: CircleAlert, bg: 'dangerSoft', fg: 'dangerText' },
  timeout: { icon: Clock, bg: 'warningSoft', fg: 'warningText' },
};

// Real progress only: "Request sent" ticks when the server accepts the start, and the second
// step when the charger's StartTransaction arrives (the old sheet ticked on a timer).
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
  const look = phase === 'idle' ? LOOK.starting : LOOK[phase];
  const Icon = look.icon;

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
      <View style={{ gap: t.space[4] }} accessibilityLiveRegion="polite">
        <View style={[styles.row, { gap: t.space[3] }]}>
          <View
            style={[
              styles.center,
              styles.badge,
              { borderRadius: t.radius.pill, backgroundColor: t.colors[look.bg] },
            ]}
          >
            <Icon color={t.colors[look.fg]} size={t.icon.nav} strokeWidth={t.icon.stroke} />
          </View>
          <View style={[styles.grow, { gap: t.space[1] / 2 }]}>
            <AppText variant="title3" accessibilityRole="header">
              {text.title}
            </AppText>
            <AppText variant="caption" tone="secondary" numberOfLines={1}>
              {chargerLine}
            </AppText>
          </View>
        </View>

        <AppText variant="callout" tone="secondary">
          {text.body}
        </AppText>

        {busy ? (
          <View
            style={{
              gap: t.space[3],
              padding: t.space[4],
              borderRadius: t.radius.control,
              backgroundColor: t.colors.surfaceSunken,
            }}
          >
            <Step label={PREPARING_COPY.stepSent} state={phase === 'waiting' ? 'done' : 'active'} />
            <Step
              label={PREPARING_COPY.stepConfirm}
              state={phase === 'waiting' ? 'active' : 'pending'}
            />
            {phase === 'waiting' ? (
              <AppText variant="caption" tone="tertiary" tabular>
                {PREPARING_COPY.timeLeft(clock(secondsLeft))}
              </AppText>
            ) : null}
          </View>
        ) : null}

        {busy ? (
          <View style={[styles.row, { gap: t.space[2] }]}>
            <Wifi color={t.colors.textTertiary} size={t.icon.meta} strokeWidth={t.icon.stroke} />
            <AppText variant="caption" tone="tertiary" style={styles.grow}>
              {PREPARING_COPY.keepOpen}
            </AppText>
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
      </View>
    </AppSheet>
  );
};

export default PreparingSheet;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1 },
  badge: { width: 48, height: 48 },
});
