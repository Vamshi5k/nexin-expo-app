import { AppCard, AppQuickPicks, AppSegmentedControl, AppText } from '@/shared/components';

import BatteryField from './BatteryField';
import StepperField from './StepperField';

import { useTheme } from '@/shared/theme';

import { brand } from '@/core/config';
import { formatPaise } from '@/shared/utils/money';

import { CHARGING_COPY, MODE_LABEL } from '../constants/charging.constants';
import type { BatteryRange, ChargeInputs, ChargeMode, Estimate } from '../types/charging.types';
import { formatKwh } from '../utils/pricing';

type ChargeInputCardProps = {
  mode: ChargeMode;
  modes: ChargeMode[];
  onMode: (mode: ChargeMode) => void;
  inputs: ChargeInputs;
  estimate: Estimate;
  gstPercent: number;
  batteryEnabled: boolean;
  // "Minimum amount is ₹100" when the total is under the brand's minimum.
  minError: string | null;
  onAmount: (text: string) => void;
  onEnergy: (text: string) => void;
  onStep: (direction: 1 | -1) => void;
  onBattery: (range: BatteryRange) => void;
  onPickTarget: (end: number) => void;
};

// "How much to charge?": the tabs, then the open tab's stepper (or the battery slider) with
// what it buys, and the brand's quick picks.
const ChargeInputCard = ({
  mode,
  modes,
  onMode,
  inputs,
  estimate,
  gstPercent,
  batteryEnabled,
  minError,
  onAmount,
  onEnergy,
  onStep,
  onBattery,
  onPickTarget,
}: ChargeInputCardProps) => {
  const t = useTheme();
  const gst = String(gstPercent);

  const body = () => {
    if (mode === 'battery') {
      return (
        <>
          <BatteryField
            range={inputs.battery}
            onChange={onBattery}
            onPickTarget={onPickTarget}
            enabled={batteryEnabled}
          />
          {minError ? (
            <AppText
              variant="caption"
              align="center"
              accessibilityLiveRegion="polite"
              style={{ color: t.colors.dangerText }}
            >
              {minError}
            </AppText>
          ) : null}
        </>
      );
    }
    if (mode === 'energy') {
      return (
        <>
          <StepperField
            label={CHARGING_COPY.enterUnits}
            value={inputs.energy}
            onChange={onEnergy}
            onStep={onStep}
            placeholder={CHARGING_COPY.unitsPlaceholder}
            suffix={CHARGING_COPY.kwh}
            hint={
              estimate.totalPaise
                ? CHARGING_COPY.approxAmount(formatPaise(estimate.totalPaise), gst)
                : null
            }
            error={minError}
            decreaseLabel={CHARGING_COPY.decrease}
            increaseLabel={CHARGING_COPY.increase}
          />
          <AppQuickPicks
            look="outline"
            compact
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
        <StepperField
          label={CHARGING_COPY.enterAmount}
          value={inputs.amount}
          onChange={onAmount}
          onStep={onStep}
          placeholder={CHARGING_COPY.amountPlaceholder}
          prefix={brand.currency.symbol}
          hint={estimate.kwh ? CHARGING_COPY.approxKwh(formatKwh(estimate.kwh), gst) : null}
          error={minError}
          decreaseLabel={CHARGING_COPY.decrease}
          increaseLabel={CHARGING_COPY.increase}
        />
        <AppQuickPicks
          look="outline"
          compact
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
    <AppCard elevation="elevated" style={{ gap: t.space[3], padding: t.space[4] }}>
      <AppText
        variant="subhead"
        accessibilityRole="header"
        style={{ fontFamily: t.type.headline.fontFamily }}
      >
        {CHARGING_COPY.howMuch}
      </AppText>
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
