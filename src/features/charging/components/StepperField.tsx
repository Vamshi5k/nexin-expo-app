import { StyleSheet, TextInput, View } from 'react-native';

import { Minus, Plus, type LucideIcon } from 'lucide-react-native';

import { AppPressable, AppText } from '@/shared/components';

import { useTheme } from '@/shared/theme';

type StepperFieldProps = {
  label: string;
  value: string;
  onChange: (text: string) => void;
  onStep: (direction: 1 | -1) => void;
  placeholder: string;
  prefix?: string;
  suffix?: string;
  hint?: string | null;
  decreaseLabel: string;
  increaseLabel: string;
};

const ROUND = 48;

type StepButtonProps = { icon: LucideIcon; label: string; onPress: () => void };

const StepButton = ({ icon: Icon, label, onPress }: StepButtonProps) => {
  const t = useTheme();
  return (
    <AppPressable
      onPress={onPress}
      haptic="selection"
      feedback="scale"
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[
        styles.round,
        {
          borderRadius: t.radius.pill,
          borderWidth: t.layout.hairline,
          borderColor: t.colors.borderStrong,
          backgroundColor: t.colors.surfaceRaised,
        },
      ]}
    >
      <Icon color={t.colors.textPrimary} size={t.icon.control} strokeWidth={t.icon.stroke} />
    </AppPressable>
  );
};

// The value large in the middle, typed or nudged with − and + either side, and the estimate it
// buys in a quiet line below.
const StepperField = ({
  label,
  value,
  onChange,
  onStep,
  placeholder,
  prefix,
  suffix,
  hint,
  decreaseLabel,
  increaseLabel,
}: StepperFieldProps) => {
  const t = useTheme();
  const typed = value.length > 0;

  return (
    <View style={{ gap: t.space[2] }}>
      <View style={[styles.row, { gap: t.space[2] }]}>
        <StepButton icon={Minus} label={decreaseLabel} onPress={() => onStep(-1)} />
        <View style={[styles.row, styles.middle, { gap: t.space[1] }]}>
          {prefix ? (
            <AppText variant="title2" tone={typed ? 'secondary' : 'tertiary'}>
              {prefix}
            </AppText>
          ) : null}
          <TextInput
            value={value}
            onChangeText={onChange}
            placeholder={placeholder}
            placeholderTextColor={t.colors.textTertiary}
            keyboardType="decimal-pad"
            returnKeyType="done"
            selectionColor={t.colors.accent}
            accessibilityLabel={label}
            maxFontSizeMultiplier={t.layout.maxFontScale}
            style={[
              t.type.display,
              t.tabularNums,
              styles.input,
              { lineHeight: undefined, color: t.colors.textPrimary },
            ]}
          />
          {suffix ? (
            <AppText variant="subhead" tone="secondary">
              {suffix}
            </AppText>
          ) : null}
        </View>
        <StepButton icon={Plus} label={increaseLabel} onPress={() => onStep(1)} />
      </View>
      {hint ? (
        <AppText variant="caption" tone="secondary" align="center" tabular>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
};

export default StepperField;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  middle: {
    flex: 1,
    justifyContent: 'center',
  },
  input: {
    minWidth: 40,
    padding: 0,
    textAlign: 'center',
  },
  round: {
    width: ROUND,
    height: ROUND,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
