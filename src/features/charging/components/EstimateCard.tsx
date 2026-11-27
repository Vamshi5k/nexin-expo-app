import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BatteryCharging, ChevronDown, Zap, type LucideIcon } from 'lucide-react-native';

import { AppCard, AppPressable, AppText } from '@/shared/components';

import { useTheme } from '@/shared/theme';

import { brand } from '@/core/config';
import { formatPaise } from '@/shared/utils/money';

import { CHARGING_COPY } from '../constants/charging.constants';
import type { Estimate } from '../types/charging.types';
import { formatGain, formatKwh, taxLines } from '../utils/pricing';

type EstimateCardProps = {
  estimate: Estimate;
  gstPercent: number;
};

type CellProps = { icon: LucideIcon; label: string; value: string };

const Cell = ({ icon: Icon, label, value }: CellProps) => {
  const t = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${label}, ${value}`}
      style={[styles.grow, { gap: t.space[1] / 2 }]}
    >
      <View style={[styles.row, { gap: t.space[1] }]}>
        <Icon color={t.colors.textTertiary} size={14} strokeWidth={t.icon.stroke} />
        <AppText variant="caption" tone="secondary">
          {label}
        </AppText>
      </View>
      <AppText variant="headline" tabular numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </AppText>
    </View>
  );
};

// The estimate (battery gain, units, amount) with the price breakdown under a toggle, so the
// total shows once instead of on two cards as in the old app.
const EstimateCard = ({ estimate, gstPercent }: EstimateCardProps) => {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const taxes = taxLines(estimate.taxPaise, gstPercent, brand.taxModel);
  const taxLabel = (kind: 'cgst' | 'sgst' | 'gst', rate: string) =>
    kind === 'cgst'
      ? CHARGING_COPY.cgst(rate)
      : kind === 'sgst'
        ? CHARGING_COPY.sgst(rate)
        : CHARGING_COPY.gst(rate);
  const rows = [
    { label: CHARGING_COPY.chargingCost, paise: estimate.basePaise },
    ...taxes.map(line => ({ label: taxLabel(line.kind, line.rate), paise: line.paise })),
  ];

  return (
    <AppCard elevation="elevated" style={{ gap: t.space[3], padding: t.space[4] }}>
      <AppText variant="caption" tone="secondary" style={styles.overline}>
        {CHARGING_COPY.estimate}
      </AppText>
      <View style={[styles.row, { gap: t.space[3] }]}>
        <Cell
          icon={BatteryCharging}
          label={CHARGING_COPY.estimateBattery}
          value={estimate.batteryGain !== null ? formatGain(estimate.batteryGain) : '–'}
        />
        <Cell
          icon={Zap}
          label={CHARGING_COPY.estimateUnits}
          value={`${formatKwh(estimate.kwh)} ${CHARGING_COPY.kwh}`}
        />
      </View>

      <View
        style={{
          gap: t.space[2],
          paddingTop: t.space[3],
          borderTopWidth: t.layout.hairline,
          borderTopColor: t.colors.border,
        }}
      >
        {open
          ? rows.map(row => (
              <View key={row.label} style={[styles.row, styles.between]}>
                <AppText variant="caption" tone="secondary">
                  {row.label}
                </AppText>
                <AppText variant="caption" tabular>
                  {formatPaise(row.paise)}
                </AppText>
              </View>
            ))
          : null}
        <AppPressable
          onPress={() => setOpen(current => !current)}
          feedback="opacity"
          accessibilityRole="button"
          accessibilityLabel={`${CHARGING_COPY.total}, ${formatPaise(estimate.totalPaise)}`}
          accessibilityHint={open ? CHARGING_COPY.hideBreakdown : CHARGING_COPY.showBreakdown}
          accessibilityState={{ expanded: open }}
          style={[styles.row, styles.between, { minHeight: t.layout.minTouch - t.space[2] }]}
        >
          <View style={[styles.row, { gap: t.space[1] }]}>
            <AppText variant="subhead" style={{ fontFamily: t.type.headline.fontFamily }}>
              {CHARGING_COPY.total}
            </AppText>
            <ChevronDown
              color={t.colors.textTertiary}
              size={t.icon.meta}
              strokeWidth={t.icon.stroke}
              style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}
            />
          </View>
          <AppText variant="title3" tabular>
            {formatPaise(estimate.totalPaise)}
          </AppText>
        </AppPressable>
      </View>
    </AppCard>
  );
};

export default EstimateCard;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  between: {
    justifyContent: 'space-between',
  },
  grow: {
    flex: 1,
  },
  overline: {
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
});
