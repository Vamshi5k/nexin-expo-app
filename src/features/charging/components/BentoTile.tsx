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
  // Taller tiles (fewer of them) get a bigger figure.
  emphasis?: 'regular' | 'medium' | 'large';
  style?: StyleProp<ViewStyle>;
};

const VALUE = { regular: 'title3', medium: 'title1', large: 'display' } as const;

const BAR = 4;

// A tile of the live grid: the icon on top; the label (full width, so it isn't cut), the value
// (tabular, cross-fading) and an optional bar at the bottom.
const BentoTile = ({
  icon: Icon,
  label,
  value,
  unit,
  note,
  bar,
  emphasis = 'regular',
  style,
}: BentoTileProps) => {
  const t = useTheme();
  const spoken = unit ? `${value}${/^[%/]/.test(unit) ? '' : ' '}${unit}` : value;

  return (
    <View
      accessible
      accessibilityLabel={`${label}, ${spoken}`}
      style={[
        styles.tile,
        {
          gap: t.space[2],
          padding: t.space[3] + t.space[1],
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
          <LiveValue
            variant={VALUE[emphasis]}
            numberOfLines={1}
            adjustsFontSizeToFit
            style={styles.shrink}
          >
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
    </View>
  );
};

export default BentoTile;

const styles = StyleSheet.create({
  // Icon at the top, the figure at the bottom: balanced at any height.
  tile: { justifyContent: 'space-between' },
  center: { alignItems: 'center', justifyContent: 'center' },
  baseline: { flexDirection: 'row', alignItems: 'baseline' },
  shrink: { flexShrink: 1 },
});
