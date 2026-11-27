import AppPressable from './AppPressable';
import AppText from './AppText';

import { useTheme, withAlpha } from '@/shared/theme';

export type AppChipProps = {
  label: string;
  selected?: boolean;
  onPress: () => void;
  // A quiet number after the label, e.g. how many items a filter holds.
  count?: number;
  role?: 'button' | 'tab';
  accessibilityLabel?: string;
};

// A pill to pick one value: white with a hairline edge, dark when selected (like the
// segmented control's thumb). Used for filters and quick picks.
const AppChip = ({
  label,
  selected = false,
  onPress,
  count,
  role = 'button',
  accessibilityLabel,
}: AppChipProps) => {
  const t = useTheme();

  return (
    <AppPressable
      onPress={onPress}
      haptic={selected ? false : 'selection'}
      feedback="opacity"
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected }}
      hitSlop={{ top: t.space[1], bottom: t.space[1] }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: t.space[1] + t.space[1] / 2,
        height: t.space[8] + t.space[1],
        paddingHorizontal: t.space[3] + t.space[1],
        borderRadius: t.radius.pill,
        borderWidth: t.layout.hairline,
        borderColor: selected ? t.colors.textPrimary : t.colors.border,
        backgroundColor: selected ? t.colors.textPrimary : t.colors.surfaceRaised,
      }}
    >
      <AppText
        variant="caption"
        numberOfLines={1}
        style={{
          fontFamily: t.type.headline.fontFamily,
          color: selected ? t.colors.surface : t.colors.textPrimary,
        }}
      >
        {label}
      </AppText>
      {count ? (
        <AppText
          variant="caption"
          tabular
          style={{ color: selected ? withAlpha(t.colors.surface, 0.65) : t.colors.textTertiary }}
        >
          {count}
        </AppText>
      ) : null}
    </AppPressable>
  );
};

export default AppChip;
