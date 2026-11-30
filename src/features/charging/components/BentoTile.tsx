import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import type { LucideIcon } from 'lucide-react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { AppText } from '@/shared/components';

import LiveValue from './LiveValue';

import { useTheme } from '@/shared/theme';

export type TileTone = 'accent' | 'success' | 'warning';

type BentoTileProps = {
  icon: LucideIcon;
  label: string;
  value: string;
  unit?: string;
  note?: string;
  tone?: TileTone;
  // Taller tiles (fewer of them) get a bigger figure.
  emphasis?: 'regular' | 'medium' | 'large';
  style?: StyleProp<ViewStyle>;
};

const VALUE = { regular: 'title3', medium: 'title2', large: 'title1' } as const;

// A gradient bento card: a wash of its own colour from the top-right corner into the raised
// surface, the icon in a circle of that colour on top, and the label, the tabular value
// (cross-fading) and an optional note at the bottom.
const BentoTile = ({
  icon: Icon,
  label,
  value,
  unit,
  note,
  tone = 'accent',
  emphasis = 'regular',
  style,
}: BentoTileProps) => {
  const t = useTheme();
  const id = `tile-${label.replace(/\W/g, '')}`;
  const color = { accent: t.colors.accent, success: t.colors.success, warning: t.colors.warning }[
    tone
  ];
  const soft = {
    accent: t.colors.accentSoft,
    success: t.colors.successSoft,
    warning: t.colors.warningSoft,
  }[tone];
  const ink = {
    accent: t.colors.accentText,
    success: t.colors.successText,
    warning: t.colors.warningText,
  }[tone];
  const spoken = unit ? `${value}${/^[%/]/.test(unit) ? '' : ' '}${unit}` : value;
  const wash = t.scheme === 'dark' ? 0.28 : 0.22;

  return (
    <View
      accessible
      accessibilityLabel={note ? `${label}, ${spoken}, ${note}` : `${label}, ${spoken}`}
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
      <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <LinearGradient id={id} x1="1" y1="0" x2="0.1" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity={wash} />
            <Stop offset="0.55" stopColor={color} stopOpacity={wash * 0.35} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>

      <View
        style={[
          styles.center,
          {
            width: t.space[8],
            height: t.space[8],
            borderRadius: t.radius.pill,
            backgroundColor: soft,
          },
        ]}
      >
        <Icon color={ink} size={t.icon.control} strokeWidth={t.icon.stroke} />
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
      </View>
    </View>
  );
};

export default BentoTile;

const styles = StyleSheet.create({
  // Icon at the top, the figure at the bottom: balanced at any height. Clips the gradient.
  tile: { justifyContent: 'space-between', overflow: 'hidden' },
  center: { alignItems: 'center', justifyContent: 'center' },
  baseline: { flexDirection: 'row', alignItems: 'baseline' },
  shrink: { flexShrink: 1 },
});
