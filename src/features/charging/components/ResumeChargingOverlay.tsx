import { StyleSheet, View } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import ResumeChargingBar from './ResumeChargingBar';

import { useTheme } from '@/shared/theme';

// The bar on screens outside the tabs, floating above the home indicator.
const ResumeChargingOverlay = () => {
  const t = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.overlay,
        {
          paddingHorizontal: t.space[4],
          paddingBottom: Math.max(insets.bottom, t.space[3]),
        },
      ]}
    >
      <ResumeChargingBar placement="screen" />
    </View>
  );
};

export default ResumeChargingOverlay;

const styles = StyleSheet.create({
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
