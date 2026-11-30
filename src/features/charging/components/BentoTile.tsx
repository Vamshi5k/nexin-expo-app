import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import type { LucideIcon } from 'lucide-react-native';

import { AppText } from '@/shared/components';

import LiveValue from './LiveValue';

import { useTheme } from '@/shared/theme';

type BentoTileProps = {
  icon: LucideIcon;
  label: string;
  value: string;
  unit?: string;
  note?: string;
  // Off for values that tick every second (a fade per tick would flicker).
  fade?: boolean;
  style?: StyleProp<ViewStyle>;
};

// A compact card: icon and label on one line, then the tabular value (cross-fading) and an
// optional note. Flat raised surface with a hairline; one accent for every icon.
const BentoTile = ({
  icon: Icon,
  label,
  value,
  unit,
  note,
  fade = true,
  style,
}: BentoTileProps) => {
  const t = useTheme();
  const spoken = unit ? `${value}${/^[%/]/.test(unit) ? '' : ' '}${unit}` : value;

  return (
    <View
      accessible
      accessibilityLabel={note ? `${label}, ${spoken}, ${note}` : `${label}, ${spoken}`}
      style={[
        {
          gap: t.space[2],
          paddingHorizontal: t.space[3],
          paddingVertical: t.space[3],
          borderRadius: t.radius.control,
          borderWidth: t.layout.hairline,
          borderColor: t.colors.border,
          backgroundColor: t.colors.surfaceRaised,
        },
        style,
      ]}
    >
      <View style={[styles.row, { gap: t.space[2] }]}>
        <View
          style={[
            styles.center,
            {
              width: t.space[6],
              height: t.space[6],
              borderRadius: t.radius.pill,
              backgroundColor: t.colors.accentSoft,
            },
          ]}
        >
          <Icon color={t.colors.accentText} size={t.icon.meta - 2} strokeWidth={t.icon.stroke} />
        </View>
        <AppText variant="caption" tone="secondary" numberOfLines={1} style={styles.shrink}>
          {label}
        </AppText>
      </View>

      <View style={{ gap: t.space[1] / 2 }}>
        <View style={[styles.baseline, { gap: t.space[1] / 2 }]}>
          {fade ? (
            <LiveValue
              variant="headline"
              numberOfLines={1}
              adjustsFontSizeToFit
              style={styles.shrink}
            >
              {value}
            </LiveValue>
          ) : (
            <AppText variant="headline" tabular numberOfLines={1} style={styles.shrink}>
              {value}
            </AppText>
          )}
          {unit ? (
            <AppText variant="caption" tone="secondary">
              {unit}
            </AppText>
          ) : null}
        </View>
        {note ? (
          <AppText variant="caption" tone="tertiary" numberOfLines={1}>
            {note}
          </AppText>
        ) : null}
      </View>
    </View>
  );
};

export default BentoTile;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  baseline: { flexDirection: 'row', alignItems: 'baseline' },
  shrink: { flexShrink: 1 },
});
