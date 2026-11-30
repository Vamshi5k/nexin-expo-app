import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import type { LucideIcon } from 'lucide-react-native';

import { AppText } from '@/shared/components';

import LiveValue from './LiveValue';

import { useTheme, withAlpha } from '@/shared/theme';

type BentoTileProps = {
  icon: LucideIcon;
  label: string;
  value: string;
  unit?: string;
  note?: string;
  // 0..1: a thin bar under the value when there is something to measure against.
  bar?: number | null;
  style?: StyleProp<ViewStyle>;
};

const BAR = 4;

// A tile of the live grid: the icon, the label under it (full width, so it isn't cut), the
// value (tabular, cross-fading) and an optional bar.
const BentoTile = ({ icon: Icon, label, value, unit, note, bar, style }: BentoTileProps) => {
  const t = useTheme();
  const spoken = unit ? `${value}${/^[%/]/.test(unit) ? '' : ' '}${unit}` : value;

  return (
    <View
      accessible
      accessibilityLabel={`${label}, ${spoken}`}
      style={[
        {
          gap: t.space[2],
          padding: t.space[4],
          borderRadius: t.radius.card,
          borderWidth: t.layout.hairline,
          borderColor: t.colors.border,
          backgroundColor: t.colors.surfaceRaised,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.center,
          {
            width: t.space[8],
            height: t.space[8],
            borderRadius: t.radius.pill,
            backgroundColor: t.colors.accentSoft,
          },
        ]}
      >
        <Icon color={t.colors.accentText} size={t.icon.control} strokeWidth={t.icon.stroke} />
      </View>
      <View style={{ gap: t.space[1] / 2 }}>
        <AppText variant="caption" tone="secondary" numberOfLines={1}>
          {label}
        </AppText>
        <View style={[styles.baseline, { gap: t.space[1] / 2 }]}>
          <LiveValue variant="title3" numberOfLines={1} adjustsFontSizeToFit style={styles.shrink}>
            {value}
          </LiveValue>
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
      {bar !== undefined && bar !== null ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            height: BAR,
            borderRadius: t.radius.pill,
            backgroundColor: withAlpha(t.colors.accent, 0.15),
            overflow: 'hidden',
          }}
        >
          <View
            style={{
              width: `${Math.round(Math.min(1, Math.max(0, bar)) * 100)}%`,
              height: BAR,
              borderRadius: t.radius.pill,
              backgroundColor: t.colors.accent,
            }}
          />
        </View>
      ) : null}
    </View>
  );
};

export default BentoTile;

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  baseline: { flexDirection: 'row', alignItems: 'baseline' },
  shrink: { flexShrink: 1 },
});
