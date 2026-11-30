import { StyleSheet, View } from 'react-native';

import { CircleHelp } from 'lucide-react-native';

import { AppBackButton, AppPressable, AppText } from '@/shared/components';

import { useTheme } from '@/shared/theme';

import { CHARGING_COPY, CHARGING_HREF } from '../constants/charging.constants';

type SetupHeaderProps = {
  onHelp?: () => void;
};

const BUTTON = 40;

const SetupHeader = ({ onHelp }: SetupHeaderProps) => {
  const t = useTheme();

  return (
    <View style={[styles.bar, { gap: t.space[2] }]}>
      <AppBackButton fallbackHref={CHARGING_HREF.map} />
      <AppText variant="headline" numberOfLines={1} accessibilityRole="header" style={styles.title}>
        {CHARGING_COPY.title}
      </AppText>
      {onHelp ? (
        <AppPressable
          onPress={onHelp}
          feedback="scale"
          accessibilityRole="button"
          accessibilityLabel={CHARGING_COPY.help}
          style={[
            styles.button,
            { borderRadius: t.radius.pill, backgroundColor: t.colors.surfaceSunken },
          ]}
        >
          <CircleHelp
            color={t.colors.textPrimary}
            size={t.icon.control}
            strokeWidth={t.icon.stroke}
          />
        </AppPressable>
      ) : (
        <View style={styles.button} />
      )}
    </View>
  );
};

export default SetupHeader;

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    flex: 1,
    textAlign: 'center',
  },
  button: {
    width: BUTTON,
    height: BUTTON,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
