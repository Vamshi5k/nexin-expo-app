import { StyleSheet, View } from 'react-native';

import AppPressable from './AppPressable';
import AppText from './AppText';

import { useTheme } from '@/shared/theme';

export type QuickPick<T extends string | number> = {
  value: T;
  label: string;
  accessibilityLabel?: string;
};

export type AppQuickPicksProps<T extends string | number> = {
  options: QuickPick<T>[];
  selected: T | null;
  onPick: (value: T) => void;
  // Grey pills (Add Money) or white pills with a hairline edge (Charging Summary).
  look?: 'sunken' | 'outline';
  // Smaller text and height, for dense screens.
  compact?: boolean;
};

// Preset values as equal grey pills in one row; the one matching the field turns dark, like
// the selected tab. Add Money's amounts and Charging Summary's amounts, kWh and targets.
const AppQuickPicks = <T extends string | number>({
  options,
  selected,
  onPick,
  look = 'sunken',
  compact = false,
}: AppQuickPicksProps<T>) => {
  const t = useTheme();
  const rest =
    look === 'outline'
      ? { backgroundColor: t.colors.surfaceRaised, borderColor: t.colors.borderStrong }
      : { backgroundColor: t.colors.surfaceSunken, borderColor: t.colors.surfaceSunken };

  return (
    <View style={[styles.wrap, { gap: t.space[2] }]}>
      {options.map(option => {
        const on = option.value === selected;
        return (
          <AppPressable
            key={String(option.value)}
            onPress={() => onPick(option.value)}
            haptic="selection"
            accessibilityRole="button"
            accessibilityLabel={option.accessibilityLabel ?? option.label}
            accessibilityState={{ selected: on }}
            style={[
              styles.pick,
              {
                paddingHorizontal: t.space[1],
                paddingVertical: compact ? t.space[1] + t.space[1] / 2 : t.space[2],
                borderRadius: t.radius.pill,
                borderWidth: t.layout.hairline,
                ...(on
                  ? { backgroundColor: t.colors.textPrimary, borderColor: t.colors.textPrimary }
                  : rest),
              },
            ]}
          >
            <AppText
              variant={compact ? 'caption' : 'subhead'}
              tabular
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{
                fontFamily: t.type.headline.fontFamily,
                color: on ? t.colors.surface : t.colors.textPrimary,
              }}
            >
              {option.label}
            </AppText>
          </AppPressable>
        );
      })}
    </View>
  );
};

export default AppQuickPicks;

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'stretch',
    flexDirection: 'row',
  },
  pick: {
    flex: 1,
    flexBasis: 0,
    minWidth: 0,
    alignItems: 'center',
  },
});
