import { StyleSheet, View, useWindowDimensions } from 'react-native';

import { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { Check } from 'lucide-react-native';

import {
  AppButton,
  AppPressable,
  AppSearchBar,
  AppSheet,
  AppSkeleton,
  AppText,
} from '@/shared/components';

import { useTheme } from '@/shared/theme';

import { AUTO_CHARGE_COPY } from '../constants/charging.constants';

type Option = { id: string; name: string };

type OptionSheetProps = {
  open: boolean;
  title: string;
  options: Option[];
  selectedId: string;
  loading: boolean;
  failed: boolean;
  query: string;
  onQuery: (text: string) => void;
  onRetry: () => void;
  onPick: (id: string) => void;
  onClose: () => void;
};

const LIST_HEIGHT_RATIO = 0.45;

// A searchable single-choice list in a sheet: the Brand and Model dropdowns.
const OptionSheet = ({
  open,
  title,
  options,
  selectedId,
  loading,
  failed,
  query,
  onQuery,
  onRetry,
  onPick,
  onClose,
}: OptionSheetProps) => {
  const t = useTheme();
  const { height } = useWindowDimensions();
  const q = query.trim().toLowerCase();
  const shown = q ? options.filter(option => option.name.toLowerCase().includes(q)) : options;

  const body = () => {
    if (loading && !options.length) {
      return (
        <View testID="options-loading" style={{ gap: t.space[2] }}>
          {[0, 1, 2, 3].map(i => (
            <AppSkeleton key={i} height={t.layout.minTouch} radius={t.radius.control} />
          ))}
        </View>
      );
    }
    if (failed && !options.length) {
      return <AppButton label={AUTO_CHARGE_COPY.retry} variant="secondary" onPress={onRetry} />;
    }
    if (!shown.length) {
      return (
        <AppText variant="callout" tone="secondary" align="center">
          {AUTO_CHARGE_COPY.noResults}
        </AppText>
      );
    }

    return (
      <BottomSheetScrollView
        style={{ maxHeight: height * LIST_HEIGHT_RATIO }}
        keyboardShouldPersistTaps="handled"
      >
        {shown.map(option => {
          const selected = option.id === selectedId;
          return (
            <AppPressable
              key={option.id}
              onPress={() => onPick(option.id)}
              feedback="opacity"
              haptic="selection"
              accessibilityRole="radio"
              accessibilityLabel={option.name}
              accessibilityState={{ checked: selected }}
              style={[
                styles.row,
                {
                  gap: t.space[3],
                  minHeight: t.layout.minTouch,
                  paddingHorizontal: t.space[3],
                  borderRadius: t.radius.control,
                  backgroundColor: selected ? t.colors.accentSoft : 'transparent',
                },
              ]}
            >
              <AppText variant="body" numberOfLines={1} style={styles.grow}>
                {option.name}
              </AppText>
              {selected ? (
                <Check color={t.colors.accentText} size={t.icon.meta} strokeWidth={2.5} />
              ) : null}
            </AppPressable>
          );
        })}
      </BottomSheetScrollView>
    );
  };

  return (
    <AppSheet open={open} onClose={onClose} title={title}>
      <AppSearchBar value={query} onChangeText={onQuery} placeholder={AUTO_CHARGE_COPY.search} />
      {body()}
    </AppSheet>
  );
};

export default OptionSheet;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  grow: {
    flex: 1,
  },
});
