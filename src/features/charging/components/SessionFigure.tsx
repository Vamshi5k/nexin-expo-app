import { StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components';

import { useTheme } from '@/shared/theme';

type SessionFigureProps = {
  label: string;
  value: string;
  unit?: string;
};

// Station Details' figure tile: a caption over a big tabular value with a small unit.
const SessionFigure = ({ label, value, unit }: SessionFigureProps) => {
  const t = useTheme();
  const spoken = unit ? `${value}${/^[%/]/.test(unit) ? '' : ' '}${unit}` : value;

  return (
    <View
      accessible
      accessibilityLabel={`${label}, ${spoken}`}
      style={[
        styles.tile,
        {
          gap: t.space[1] / 2,
          paddingHorizontal: t.space[3],
          paddingVertical: t.space[2] + t.space[1] / 2,
          borderRadius: t.radius.control,
          borderWidth: t.layout.hairline,
          borderColor: t.colors.border,
          backgroundColor: t.colors.surfaceRaised,
        },
      ]}
    >
      <AppText variant="caption" tone="secondary" numberOfLines={1}>
        {label}
      </AppText>
      <View style={[styles.baseline, { gap: t.space[1] / 2 }]}>
        <AppText variant="headline" tabular numberOfLines={1} style={styles.shrink}>
          {value}
        </AppText>
        {unit ? (
          <AppText variant="caption" tone="secondary">
            {unit}
          </AppText>
        ) : null}
      </View>
    </View>
  );
};

export default SessionFigure;

const styles = StyleSheet.create({
  tile: { flexBasis: '47%', flexGrow: 1 },
  baseline: { flexDirection: 'row', alignItems: 'baseline' },
  shrink: { flexShrink: 1 },
});
