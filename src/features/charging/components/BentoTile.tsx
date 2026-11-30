import type { ReactNode } from 'react';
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
  // 'accent' tints the tile for the figure that matters most.
  tone?: 'plain' | 'accent';
  size?: 'regular' | 'large';
  style?: StyleProp<ViewStyle>;
  // Read as one item; tiles with extra content pass the whole sentence.
  accessibilityLabel?: string;
  children?: ReactNode;
};

// One tile of the live grid: icon and label on top, the value (tabular, cross-fading) at the
// bottom, so tiles of different heights still line their numbers up.
const BentoTile = ({
  icon: Icon,
  label,
  value,
  unit,
  note,
  tone = 'plain',
  size = 'regular',
  style,
  accessibilityLabel,
  children,
}: BentoTileProps) => {
  const t = useTheme();
  const accent = tone === 'accent';
  const spoken = unit ? `${value}${/^[%/]/.test(unit) ? '' : ' '}${unit}` : value;

  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel ?? `${label}, ${spoken}`}
      style={[
        styles.tile,
        {
          gap: t.space[3],
          padding: t.space[4],
          borderRadius: t.radius.card,
          borderWidth: t.layout.hairline,
          borderColor: accent ? 'transparent' : t.colors.border,
          backgroundColor: accent ? t.colors.accentSoft : t.colors.surfaceRaised,
        },
        style,
      ]}
    >
      <View style={[styles.row, { gap: t.space[2] }]}>
        <View
          style={[
            styles.center,
            {
              width: t.space[6] + t.space[1],
              height: t.space[6] + t.space[1],
              borderRadius: t.radius.pill,
              backgroundColor: accent ? t.colors.surfaceRaised : t.colors.accentSoft,
            },
          ]}
        >
          <Icon color={t.colors.accentText} size={t.icon.meta} strokeWidth={t.icon.stroke} />
        </View>
        <AppText variant="caption" tone="secondary" numberOfLines={1} style={styles.shrink}>
          {label}
        </AppText>
      </View>

      <View style={{ gap: t.space[1] / 2 }}>
        <View style={[styles.baseline, { gap: t.space[1] / 2 }]}>
          <LiveValue
            variant={size === 'large' ? 'numeral' : 'title3'}
            numberOfLines={1}
            adjustsFontSizeToFit
            style={styles.shrink}
          >
            {value}
          </LiveValue>
          {unit ? (
            <AppText variant={size === 'large' ? 'headline' : 'caption'} tone="secondary">
              {unit}
            </AppText>
          ) : null}
        </View>
        {note ? (
          <AppText variant="caption" tone="tertiary" tabular numberOfLines={1}>
            {note}
          </AppText>
        ) : null}
        {children}
      </View>
    </View>
  );
};

export default BentoTile;

const styles = StyleSheet.create({
  tile: { justifyContent: 'space-between' },
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  baseline: { flexDirection: 'row', alignItems: 'baseline' },
  shrink: { flexShrink: 1 },
});
