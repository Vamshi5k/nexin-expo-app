import { StyleSheet, View } from 'react-native';

import { ArrowDownLeft, Zap } from 'lucide-react-native';

import { AppText } from '@/shared/components';

import { useTheme } from '@/shared/theme';

import type { WalletTransaction } from '../types/wallet.types';
import {
  recentStamp,
  signedAmount,
  transactionDate,
  transactionTitle,
} from '../utils/transactions';

type TransactionRowProps = {
  transaction: WalletTransaction;
  // "Today, 4:05 pm" on the Wallet tab; History, grouped by month, shows the full date.
  recent?: boolean;
};

// One wallet movement: a round icon (money in, or a charge), title over the date, and the
// signed amount: money in green, money out red.
const TransactionRow = ({ transaction, recent = false }: TransactionRowProps) => {
  const t = useTheme();
  const credit = transaction.type === 'credit';
  const Icon = credit ? ArrowDownLeft : Zap;
  const title = transactionTitle(transaction);
  const amount = signedAmount(transaction);
  const date = transactionDate(transaction.createdAt);
  const shownDate = recent ? recentStamp(transaction.createdAt) : date;

  return (
    <View
      accessible
      accessibilityLabel={`${title}, ${amount}${date ? `, ${date}` : ''}`}
      style={[
        styles.row,
        { gap: t.space[2] + t.space[1] / 2, paddingVertical: t.space[2] + t.space[1] / 2 },
      ]}
    >
      <View
        style={[
          styles.center,
          {
            width: t.space[8],
            height: t.space[8],
            borderRadius: t.radius.pill,
            backgroundColor: credit ? t.colors.successSoft : t.colors.dangerSoft,
          },
        ]}
      >
        <Icon
          color={credit ? t.colors.successText : t.colors.dangerText}
          fill={credit ? 'none' : t.colors.dangerText}
          size={t.icon.meta - 2}
          strokeWidth={t.icon.stroke}
        />
      </View>

      <View style={styles.grow}>
        <AppText
          variant="subhead"
          numberOfLines={1}
          style={{ fontFamily: t.type.headline.fontFamily }}
        >
          {title}
        </AppText>
        {shownDate ? (
          <AppText variant="caption" tone="tertiary" tabular numberOfLines={1}>
            {shownDate}
          </AppText>
        ) : null}
      </View>

      <AppText
        variant="subhead"
        tabular
        style={{
          fontFamily: t.type.headline.fontFamily,
          color: credit ? t.colors.successText : t.colors.dangerText,
        }}
      >
        {amount}
      </AppText>
    </View>
  );
};

export default TransactionRow;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: {
    flex: 1,
  },
});
