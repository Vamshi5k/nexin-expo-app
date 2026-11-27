import { AppCard, AppQuickPicks, AppSegmentedControl } from '@/shared/components';

import BatteryField from './BatteryField';
import ValueField from './ValueField';

import { useTheme } from '@/shared/theme';

import { brand } from '@/core/config';
import { formatPaise, formatRate } from '@/shared/utils/money';

import { CHARGING_COPY, MODE_LABEL } from '../constants/charging.constants';
import type { BatteryRange, ChargeInputs, ChargeMode } from '../types/charging.types';

type ChargeInputCardProps = {
  mode: ChargeMode;
  modes: ChargeMode[];
  onMode: (mode: ChargeMode) => void;
  inputs: ChargeInputs;
  ratePaise: number;
  batteryEnabled: boolean;
  onAmount: (text: string) => void;
  onEnergy: (text: string) => void;
  onBattery: (range: BatteryRange) => void;
  onPickTarget: (end: number) => void;
};

// How much to charge: the tabs, then the open tab's field with its quick picks (the brand's
// amounts and kWh, or battery targets).
const ChargeInputCard = ({
  mode,
  modes,
  onMode,
  inputs,
  ratePaise,
  batteryEnabled,
  onAmount,
  onEnergy,
  onBattery,
  onPickTarget,
}: ChargeInputCardProps) => {
  const t = useTheme();

  const body = () => {
    if (mode === 'battery') {
      return (
        <BatteryField
          range={inputs.battery}
          onChange={onBattery}
          onPickTarget={onPickTarget}
          enabled={batteryEnabled}
        />
      );
    }
    if (mode === 'energy') {
      return (
        <>
          <ValueField
            label={CHARGING_COPY.enterUnits}
            value={inputs.energy}
            onChange={onEnergy}
            placeholder={CHARGING_COPY.unitsPlaceholder}
            suffix={CHARGING_COPY.kwh}
            hint={ratePaise ? CHARGING_COPY.ratePerUnit(formatRate(ratePaise)) : null}
          />
          <AppQuickPicks
            options={brand.quickChargeKwh.map(value => ({
              value,
              label: `${value} ${CHARGING_COPY.kwh}`,
            }))}
            selected={Number(inputs.energy) || null}
            onPick={value => onEnergy(String(value))}
          />
        </>
      );
    }
    return (
      <>
        <ValueField
          label={CHARGING_COPY.enterAmount}
          value={inputs.amount}
          onChange={onAmount}
          placeholder={CHARGING_COPY.amountPlaceholder}
          prefix={brand.currency.symbol}
        />
        <AppQuickPicks
          options={brand.quickChargeRupees.map(value => ({
            value,
            label: formatPaise(value * 100),
          }))}
          selected={Number(inputs.amount) || null}
          onPick={value => onAmount(String(value))}
        />
      </>
    );
  };

  return (
    <AppCard elevation="elevated" style={{ gap: t.space[4], padding: t.space[4] }}>
      {modes.length > 1 ? (
        <AppSegmentedControl
          segments={modes.map(value => ({ value, label: MODE_LABEL[value] }))}
          value={mode}
          onChange={onMode}
          accessibilityLabel={CHARGING_COPY.modesLabel}
        />
      ) : null}
      {body()}
    </AppCard>
  );
};

export default ChargeInputCard;
