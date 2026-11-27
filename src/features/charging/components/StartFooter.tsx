import { StyleSheet, View } from 'react-native';

import { Wallet, Zap } from 'lucide-react-native';

import { AppButton, AppText } from '@/shared/components';

import { useTheme } from '@/shared/theme';

import { formatPaise } from '@/shared/utils/money';

import { CHARGING_COPY } from '../constants/charging.constants';

type StartFooterProps = {
  balancePaise: number;
  totalPaise: number;
  enabled: boolean;
  onStart: () => void;
};

// Pinned under the scroll: the wallet balance (red when it won't cover the total) and Start,
// which shows the amount once there is one.
const StartFooter = ({ balancePaise, totalPaise, enabled, onStart }: StartFooterProps) => {
  const t = useTheme();
  const short = totalPaise > balancePaise;

  return (
    <View style={{ gap: t.space[2] }}>
      <View
        accessible
        accessibilityLabel={`${CHARGING_COPY.wallet} ${formatPaise(balancePaise)}`}
        style={[styles.row, { gap: t.space[1] + t.space[1] / 2 }]}
      >
        <Wallet color={t.colors.textTertiary} size={14} strokeWidth={t.icon.stroke} />
        <AppText variant="caption" tone="secondary">
          {CHARGING_COPY.wallet}
        </AppText>
        <AppText
          variant="caption"
          tabular
          style={{
            fontFamily: t.type.headline.fontFamily,
            color: short && totalPaise > 0 ? t.colors.dangerText : t.colors.textPrimary,
          }}
        >
          {formatPaise(balancePaise)}
        </AppText>
      </View>
      <AppButton
        label={
          totalPaise > 0 ? CHARGING_COPY.startWith(formatPaise(totalPaise)) : CHARGING_COPY.start
        }
        icon={Zap}
        disabled={!enabled}
        onPress={onStart}
      />
    </View>
  );
};

export default StartFooter;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
