import { StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components';

import StatusDot from './StatusDot';

import { useTheme } from '@/shared/theme';

import type { ConnectorState } from '@brand/schema';

import { statusInk } from '../utils/connector';

type StatusLabelProps = {
  label: string;
  state: ConnectorState;
};

// A glowing dot in the state's colour and the label in a readable shade of it, with no pill
// behind. The dot pulses while charging.
const StatusLabel = ({ label, state }: StatusLabelProps) => {
  const t = useTheme();
  const main = t.colors.status.connector[state].main;

  return (
    <View style={[styles.row, { gap: t.space[2] + t.space[1] / 2 }]}>
      <StatusDot color={main} glow live={state === 'charging'} />
      <AppText
        variant="caption"
        numberOfLines={1}
        style={[styles.shrink, { color: t.colors[statusInk(state)] }]}
      >
        {label}
      </AppText>
    </View>
  );
};

export default StatusLabel;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  shrink: {
    flexShrink: 1,
  },
});
