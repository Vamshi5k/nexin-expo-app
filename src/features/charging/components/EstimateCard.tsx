import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BatteryCharging, ChevronDown, Timer, Zap, type LucideIcon } from 'lucide-react-native';

import { AppCard, AppFade, AppPressable, AppText } from '@/shared/components';

import { useTheme, withAlpha } from '@/shared/theme';

import { brand } from '@/core/config';
import { formatPaise } from '@/shared/utils/money';

import { CHARGING_COPY } from '../constants/charging.constants';
import type { Estimate } from '../types/charging.types';
import { batteryAfter, formatGain, formatKwh, minutesFor, taxLines } from '../utils/pricing';

type EstimateCardProps = {
  estimate: Estimate;
  gstPercent: number;
  // On the Battery % tab the driver set where they start, so the tile shows start → end;
  // elsewhere only the gain is known.
  range: { start: number; end: number } | null;
  powerKw: number | null;
};

type TileProps = {
  id: string;
  icon: LucideIcon;
  value: string;
  label: string;
  // The tile's own colour: the soft wash and icon circle use `fill`, the icon `ink`.
  fill: string;
  ink: string;
};

const SOFT = 0.14;

// A white tile with a hairline edge, a soft wash of its colour from the top, and its icon in a
// tinted circle over the value and label.
const Tile = ({ id, icon: Icon, value, label, fill, ink }: TileProps) => {
  const t = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${label}, ${value}`}
      style={[
        styles.grow,
        styles.clip,
        {
          gap: t.space[2],
          padding: t.space[2] + t.space[1] / 2,
          borderRadius: t.radius.control,
          borderWidth: t.layout.hairline,
          borderColor: t.colors.borderStrong,
          backgroundColor: t.colors.surfaceRaised,
        },
      ]}
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <AppFade id={`tile-${id}`} color={fill} from={0.1} to={0} top />
      </View>
      <View
        style={[
          styles.center,
          {
            width: t.space[6],
            height: t.space[6],
            borderRadius: t.radius.pill,
            backgroundColor: withAlpha(fill, SOFT),
          },
        ]}
      >
        <Icon color={ink} size={12} strokeWidth={2} />
      </View>
      <View style={{ gap: t.space[1] / 2 }}>
        <AppText
          variant="subhead"
          tabular
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{ fontFamily: t.type.headline.fontFamily }}
        >
          {value}
        </AppText>
        <AppText variant="caption" tone="secondary" numberOfLines={1}>
          {label}
        </AppText>
      </View>
    </View>
  );
};

// "You'll get": energy, battery from → to and a rough time as three tiles, then the total to
// pay with the price breakdown under a toggle.
const EstimateCard = ({ estimate, gstPercent, range, powerKw }: EstimateCardProps) => {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const battery = () => {
    if (estimate.batteryGain === null || estimate.kwh <= 0) return '–';
    if (range) return `${range.start}→${batteryAfter(range.start, estimate.batteryGain)}%`;
    return formatGain(estimate.batteryGain);
  };
  const minutes = minutesFor(estimate.kwh, powerKw);
  const taxes = taxLines(estimate.taxPaise, gstPercent, brand.taxModel);
  const taxLabel = (kind: 'cgst' | 'sgst' | 'gst', rate: string) => {
    if (kind === 'cgst') return CHARGING_COPY.cgst(rate);
    if (kind === 'sgst') return CHARGING_COPY.sgst(rate);
    return CHARGING_COPY.gst(rate);
  };
  const rows = [
    { label: CHARGING_COPY.chargingCost, paise: estimate.basePaise },
    ...taxes.map(line => ({ label: taxLabel(line.kind, line.rate), paise: line.paise })),
  ];

  return (
    <AppCard elevation="elevated" style={{ gap: t.space[3], padding: t.space[4] }}>
      <AppText
        variant="subhead"
        accessibilityRole="header"
        style={{ fontFamily: t.type.headline.fontFamily }}
      >
        {CHARGING_COPY.youGet}
      </AppText>
      <View style={[styles.row, { gap: t.space[2] }]}>
        <Tile
          id="energy"
          icon={Zap}
          value={formatKwh(estimate.kwh)}
          label={CHARGING_COPY.kwh}
          fill={t.colors.accent}
          ink={t.colors.accentText}
        />
        <Tile
          id="battery"
          icon={BatteryCharging}
          value={battery()}
          label={CHARGING_COPY.batteryTile}
          fill={t.colors.success}
          ink={t.colors.successText}
        />
        <Tile
          id="time"
          icon={Timer}
          fill={t.colors.warning}
          ink={t.colors.warningText}
          value={minutes !== null ? `~${minutes}` : '–'}
          label={CHARGING_COPY.minutes}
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
          style={[styles.row, styles.between, { minHeight: t.layout.minTouch - t.space[1] }]}
        >
          <View style={[styles.row, { gap: t.space[1] }]}>
            <AppText variant="subhead" style={{ fontFamily: t.type.headline.fontFamily }}>
              {CHARGING_COPY.total}
            </AppText>
            <ChevronDown
              color={t.colors.textSecondary}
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
  clip: {
    overflow: 'hidden',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
