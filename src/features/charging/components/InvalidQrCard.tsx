import { StyleSheet, View } from 'react-native';

import { ScanLine } from 'lucide-react-native';

import { AppButton, AppCard, AppText } from '@/shared/components';

import { useTheme } from '@/shared/theme';

import { SCANNER_COPY } from '../constants/charging.constants';

type InvalidQrCardProps = {
  onScanAgain: () => void;
};

const InvalidQrCard = ({ onScanAgain }: InvalidQrCardProps) => {
  const t = useTheme();

  return (
    <AppCard elevation="elevated" style={{ gap: t.space[4] }}>
      <View style={[styles.row, { gap: t.space[3] }]} accessibilityRole="alert">
        <View
          style={[
            styles.icon,
            { borderRadius: t.radius.pill, backgroundColor: t.colors.warningSoft },
          ]}
        >
          <ScanLine
            color={t.colors.warningText}
            size={t.icon.control}
            strokeWidth={t.icon.stroke}
          />
        </View>
        <View style={[styles.grow, { gap: t.space[1] / 2 }]}>
          <AppText variant="headline">{SCANNER_COPY.invalidTitle}</AppText>
          <AppText variant="callout" tone="secondary">
            {SCANNER_COPY.invalidBody}
          </AppText>
        </View>
      </View>
      <AppButton label={SCANNER_COPY.scanAgain} onPress={onScanAgain} fullWidth />
    </AppCard>
  );
};

export default InvalidQrCard;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  grow: { flex: 1 },
  icon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
});
