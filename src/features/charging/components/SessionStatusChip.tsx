import { StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components';

import { useTheme } from '@/shared/theme';

import { SESSION_COPY } from '../constants/charging.constants';
import type { SessionState } from '../types/charging.types';

type SessionStatusChipProps = {
  state: SessionState;
};

const SessionStatusChip = ({ state }: SessionStatusChipProps) => {
  const t = useTheme();
  const look = {
    active: {
      bg: t.colors.accentSoft,
      dot: t.colors.accent,
      ink: t.colors.accentText,
      label: SESSION_COPY.live,
    },
    completed: {
      bg: t.colors.successSoft,
      dot: t.colors.success,
      ink: t.colors.successText,
      label: SESSION_COPY.completed,
    },
    failed: {
      bg: t.colors.dangerSoft,
      dot: t.colors.danger,
      ink: t.colors.dangerText,
      label: SESSION_COPY.failed,
    },
    unknown: {
      bg: t.colors.surfaceSunken,
      dot: t.colors.textTertiary,
      ink: t.colors.textSecondary,
      label: SESSION_COPY.unknown,
    },
  }[state];

  return (
    <View
      accessible
      accessibilityLabel={look.label}
      style={[
        styles.row,
        {
          gap: t.space[1] + t.space[1] / 2,
          paddingHorizontal: t.space[2] + t.space[1] / 2,
          paddingVertical: t.space[1],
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
  );
};

export default SessionStatusChip;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 8, height: 8 },
});
