import { StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/shared/components';

import { useTheme } from '@/shared/theme';

type ValueFieldProps = {
  label: string;
  value: string;
  onChange: (text: string) => void;
  placeholder: string;
  prefix?: string;
  suffix?: string;
  hint?: string | null;
};

// A large number on a thin line, like Add Money: an optional symbol before it, a unit after, and
// a quiet hint below. The line turns to the accent once something is typed.
const ValueField = ({
  label,
  value,
  onChange,
  placeholder,
  prefix,
  suffix,
  hint,
}: ValueFieldProps) => {
  const t = useTheme();
  const typed = value.length > 0;

  return (
    <View style={{ gap: t.space[2] }}>
      <AppText variant="caption" tone="secondary" style={styles.overline}>
        {label}
      </AppText>
      <View style={[styles.row, { gap: t.space[1] }]}>
        {prefix ? (
          <AppText variant="title1" tone={typed ? 'primary' : 'tertiary'}>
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
            { lineHeight: undefined, color: t.colors.textPrimary },
          ]}
        />
        {suffix ? (
          <AppText variant="subhead" tone="secondary">
            {suffix}
          </AppText>
        ) : null}
      </View>
      <View
        style={{
          height: 1.5,
          borderRadius: 1,
          backgroundColor: typed ? t.colors.accent : t.colors.border,
        }}
      />
      {hint ? (
        <AppText variant="caption" tone="tertiary">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
};

export default ValueField;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    padding: 0,
  },
  overline: {
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
});
