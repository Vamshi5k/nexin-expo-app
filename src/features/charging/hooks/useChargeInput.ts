import { useState } from 'react';

import { brand } from '@/core/config';

import {
  AMOUNT_MAX_LENGTH,
  AMOUNT_STEP_RUPEES,
  BATTERY_DEFAULT,
  BATTERY_MAX,
  BATTERY_STEP,
  ENERGY_MAX_LENGTH,
  ENERGY_STEP_KWH,
} from '../constants/charging.constants';
import type { BatteryRange, ChargeInputs, ChargeMode } from '../types/charging.types';
import { cleanDecimal, estimate, snapRange, stepAmount, stepValue } from '../utils/pricing';

type ChargeInputOptions = {
  isDc: boolean;
  ratePaise: number;
  gstPercent: number;
  capacityKwh: number | null;
};

// How much to charge: by amount, by kWh or (DC only) by battery %. Each tab keeps its own value
// when you switch, and the estimate follows the open tab.
export const useChargeInput = ({
  isDc,
  ratePaise,
  gstPercent,
  capacityKwh,
}: ChargeInputOptions) => {
  const [picked, setPicked] = useState<ChargeMode>('amount');
  const [inputs, setInputs] = useState<ChargeInputs>({
    amount: '',
    energy: '',
    battery: BATTERY_DEFAULT,
  });

  const modes: ChargeMode[] = isDc ? ['amount', 'energy', 'battery'] : ['amount', 'energy'];
  const mode = modes.includes(picked) ? picked : 'amount';

  const setBattery = (range: BatteryRange) =>
    setInputs(current => ({ ...current, battery: snapRange(range, BATTERY_STEP, BATTERY_MAX) }));

  return {
    mode,
    modes,
    setMode: setPicked,
    inputs,
    setAmount: (text: string) =>
      setInputs(current => ({ ...current, amount: cleanDecimal(text, AMOUNT_MAX_LENGTH) })),
    setEnergy: (text: string) =>
      setInputs(current => ({ ...current, energy: cleanDecimal(text, ENERGY_MAX_LENGTH) })),
    setBattery,
    // − / + on the open tab's value (Battery uses its slider instead).
    step: (direction: 1 | -1) =>
      setInputs(current =>
        mode === 'energy'
          ? { ...current, energy: stepValue(current.energy, ENERGY_STEP_KWH, direction) }
          : {
              ...current,
              amount: stepAmount(
                current.amount,
                AMOUNT_STEP_RUPEES,
                brand.minChargeRupees,
                direction,
              ),
            },
      ),
    pickTarget: (end: number) =>
      setBattery({ start: Math.min(inputs.battery.start, end - BATTERY_STEP), end }),
    estimate: estimate({ mode, inputs, ratePaise, gstPercent, capacityKwh }),
  };
};
