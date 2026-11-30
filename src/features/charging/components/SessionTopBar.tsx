import { StyleSheet, View } from 'react-native';

import { ChevronLeft } from 'lucide-react-native';

import { AppPressable, AppText } from '@/shared/components';

import { useTheme } from '@/shared/theme';

import { SESSION_COPY } from '../constants/charging.constants';
import type { SessionChip } from '../hooks/useActiveSession';

type SessionTopBarProps = {
  title: string;
  subtitle: string | null;
  chip: SessionChip | null;
  onBack: () => void;
};

// Solid surfaces (no blur, so Android matches iOS): a round back button, the station as the
// title, and a status chip driven by the socket and the session.
const SessionTopBar = ({ title, subtitle, chip, onBack }: SessionTopBarProps) => {
  const t = useTheme();
  const look = chip
    ? {
        charging: {
          bg: t.colors.accentSoft,
          dot: t.colors.accent,
          ink: t.colors.accentText,
          label: SESSION_COPY.live,
        },
        reconnecting: {
          bg: t.colors.warningSoft,
          dot: t.colors.warning,
          ink: t.colors.warningText,
          label: SESSION_COPY.reconnecting,
        },
        stopping: {
          bg: t.colors.warningSoft,
          dot: t.colors.warning,
          ink: t.colors.warningText,
          label: SESSION_COPY.stopping,
        },
        completed: {
          bg: t.colors.successSoft,
          dot: t.colors.success,
          ink: t.colors.successText,
          label: SESSION_COPY.completed,
        },
        stopped: {
          bg: t.colors.dangerSoft,
          dot: t.colors.danger,
          ink: t.colors.dangerText,
          label: SESSION_COPY.failed,
        },
      }[chip]
    : null;

  return (
    <View style={[styles.row, { gap: t.space[3] }]}>
      <AppPressable
        onPress={onBack}
        feedback="scale"
        haptic="light"
        accessibilityRole="button"
        accessibilityLabel="Back"
        style={[
          styles.center,
          {
            width: t.layout.minTouch,
            height: t.layout.minTouch,
            borderRadius: t.radius.pill,
            borderWidth: t.layout.hairline,
            borderColor: t.colors.border,
            backgroundColor: t.colors.surfaceRaised,
          },
        ]}
      >
        <ChevronLeft color={t.colors.textPrimary} size={t.icon.nav} strokeWidth={t.icon.stroke} />
      </AppPressable>

      <View style={[styles.grow, { gap: t.space[1] / 2 }]}>
        <AppText
          variant="headline"
          numberOfLines={1}
          ellipsizeMode="tail"
          accessibilityRole="header"
        >
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" tone="secondary" numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>

      {look ? (
        <View
          accessible
          accessibilityLabel={look.label}
          style={[
            styles.row,
            {
              gap: t.space[1] + t.space[1] / 2,
              paddingHorizontal: t.space[3],
              paddingVertical: t.space[1] + t.space[1] / 2,
              borderRadius: t.radius.pill,
              backgroundColor: look.bg,
            },
          ]}
        >
          <View style={[styles.dot, { borderRadius: t.radius.pill, backgroundColor: look.dot }]} />
          <AppText
            variant="caption"
            style={{ color: look.ink, fontFamily: t.type.headline.fontFamily }}
          >
            {look.label}
          </AppText>
        </View>
      ) : null}
    </View>
  );
};

export default SessionTopBar;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1 },
  dot: { width: 8, height: 8 },
});
