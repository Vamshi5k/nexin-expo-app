import { StyleSheet, TextInput, View } from 'react-native';

import { Minus, Plus, type LucideIcon } from 'lucide-react-native';

import { AppPressable, AppText } from '@/shared/components';

import { TYPE_SCALE, useTheme } from '@/shared/theme';

type StepperFieldProps = {
  label: string;
  value: string;
  onChange: (text: string) => void;
  onStep: (direction: 1 | -1) => void;
  placeholder: string;
  prefix?: string;
  suffix?: string;
  hint?: string | null;
  // A problem with the value (e.g. under the minimum), shown in red in place of the hint.
  error?: string | null;
  decreaseLabel: string;
  increaseLabel: string;
};

const ROUND = 40;
// Tabular digits are all one width, about 0.62 of the font size in Inter; a little slack covers
// the decimal point and the caret.
const DIGIT_WIDTH = 0.62;
const SLACK = 12;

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
      <Icon color={t.colors.textPrimary} size={t.icon.meta} strokeWidth={t.icon.stroke} />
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
  error,
  decreaseLabel,
  increaseLabel,
}: StepperFieldProps) => {
  const t = useTheme();
  const typed = value.length > 0;
  // A TextInput keeps the width it first laid out at, so typed digits scrolled out of sight;
  // it is sized to its text instead, which keeps the number centred too.
  const width =
    Math.max(1, (value || placeholder).length) * TYPE_SCALE.title1.size * DIGIT_WIDTH + SLACK;

  return (
    <View style={{ gap: t.space[2] }}>
      <View style={[styles.row, { gap: t.space[2] }]}>
        <StepButton icon={Minus} label={decreaseLabel} onPress={() => onStep(-1)} />
        <View style={[styles.row, styles.middle, { gap: t.space[1] }]}>
          {prefix ? (
            <AppText variant="title3" tone={typed ? 'secondary' : 'tertiary'}>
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
              t.type.title1,
              t.tabularNums,
              styles.input,
              { width, lineHeight: undefined, color: t.colors.textPrimary },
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
      {error || hint ? (
        <AppText
          variant="caption"
          tone={error ? undefined : 'secondary'}
          align="center"
          tabular
          accessibilityLiveRegion={error ? 'polite' : undefined}
          style={error ? { color: t.colors.dangerText } : undefined}
        >
          {error ?? hint}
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
