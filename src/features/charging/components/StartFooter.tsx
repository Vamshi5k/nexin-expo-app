import { StyleSheet, View } from 'react-native';

import { Wallet, Zap } from 'lucide-react-native';

import { AppButton, AppPressable, AppText } from '@/shared/components';

import { useTheme } from '@/shared/theme';

import { formatPaise } from '@/shared/utils/money';

import { CHARGING_COPY } from '../constants/charging.constants';

type StartFooterProps = {
  balancePaise: number;
  totalPaise: number;
  enabled: boolean;
  onStart: () => void;
  onAddMoney: () => void;
};

// Pinned under the scroll: the wallet balance (red when it won't cover the total) with Add money,
// and Pay & start with the amount.
const StartFooter = ({
  balancePaise,
  totalPaise,
  enabled,
  onStart,
  onAddMoney,
}: StartFooterProps) => {
  const t = useTheme();
  const short = totalPaise > 0 && totalPaise > balancePaise;

  return (
    <View style={{ gap: t.space[3] }}>
      <View style={[styles.row, styles.between]}>
        <View
          accessible
          accessibilityLabel={`${CHARGING_COPY.wallet} ${formatPaise(balancePaise)}`}
          style={[styles.row, { gap: t.space[2] }]}
        >
          <Wallet color={t.colors.textSecondary} size={t.icon.meta} strokeWidth={t.icon.stroke} />
          <AppText variant="caption" tone="secondary">
            {CHARGING_COPY.wallet}
          </AppText>
          <AppText
            variant="caption"
            tabular
            style={{
              fontFamily: t.type.headline.fontFamily,
              color: short || balancePaise <= 0 ? t.colors.dangerText : t.colors.textPrimary,
            }}
          >
            {formatPaise(balancePaise)}
          </AppText>
        </View>
        <AppPressable
          onPress={onAddMoney}
          feedback="opacity"
          accessibilityRole="link"
          accessibilityLabel={CHARGING_COPY.addMoneyLink}
          hitSlop={{ top: t.space[2], bottom: t.space[2], left: t.space[2], right: t.space[2] }}
        >
          <AppText
            variant="caption"
            style={{ color: t.colors.accentText, fontFamily: t.type.headline.fontFamily }}
          >
            {CHARGING_COPY.addMoneyLink}
          </AppText>
        </AppPressable>
      </View>
      <AppButton
        label={
          totalPaise > 0
            ? CHARGING_COPY.payAndStart(formatPaise(totalPaise))
            : CHARGING_COPY.payAndStartEmpty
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
  },
  between: {
    justifyContent: 'space-between',
  },
});
