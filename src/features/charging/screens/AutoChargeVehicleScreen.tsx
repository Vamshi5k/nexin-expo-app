import { Cpu, Hash, Zap } from 'lucide-react-native';

import { AppButton, AppFormInput, AppPageHeader, AppScreen } from '@/shared/components';

import OptionSheet from '../components/OptionSheet';
import SelectField from '../components/SelectField';

import { useTheme } from '@/shared/theme';

import { brand } from '@/core/config';

import {
  AUTO_CHARGE_COPY,
  AUTO_CHARGE_MAX_AMOUNT_LENGTH,
  CHARGING_HREF,
} from '../constants/charging.constants';
import { useAutoChargeVehicle } from '../hooks/useAutoChargeVehicle';

type AutoChargeVehicleScreenProps = {
  macId: string;
};

// Auto Charge Vehicle (BLUEPRINT C6), from the sheet's "Add New Vehicle": links the MAC to the
// driver's vehicle of the picked model.
const AutoChargeVehicleScreen = ({ macId }: AutoChargeVehicleScreenProps) => {
  const t = useTheme();
  const form = useAutoChargeVehicle(macId);

  return (
    <>
      <AppScreen
        scroll
        wash
        contentStyle={{ gap: t.space[4], paddingTop: t.space[2] }}
        footer={
          <AppButton
            label={AUTO_CHARGE_COPY.submit}
            icon={Zap}
            onPress={form.submit}
            loading={form.saving}
          />
        }
      >
        <AppPageHeader title={AUTO_CHARGE_COPY.title} fallbackHref={CHARGING_HREF.map} />

        <SelectField
          label={AUTO_CHARGE_COPY.brand}
          value={form.brandName}
          placeholder={AUTO_CHARGE_COPY.brandPlaceholder}
          onPress={() => form.openPicker('brand')}
          error={form.brandError}
        />
        <SelectField
          label={AUTO_CHARGE_COPY.model}
          value={form.modelName}
          placeholder={
            form.hasBrand ? AUTO_CHARGE_COPY.modelPlaceholder : AUTO_CHARGE_COPY.modelNeedsBrand
          }
          onPress={() => form.openPicker('model')}
          disabled={!form.hasBrand}
          error={form.modelError}
        />
        <AppFormInput
          control={form.control}
          name="macId"
          label={AUTO_CHARGE_COPY.macId}
          placeholder={AUTO_CHARGE_COPY.macIdPlaceholder}
          icon={Cpu}
          autoCapitalize="characters"
          autoCorrect={false}
        />
        <AppFormInput
          control={form.control}
          name="regNo"
          label={AUTO_CHARGE_COPY.regNo}
          placeholder={brand.regNoPlaceholder}
          icon={Hash}
          autoCapitalize="characters"
          autoCorrect={false}
        />
        <AppFormInput
          control={form.control}
          name="maxAmount"
          label={AUTO_CHARGE_COPY.maxAmount}
          placeholder={AUTO_CHARGE_COPY.maxAmountPlaceholder}
          prefix={brand.currency.symbol}
          keyboardType="number-pad"
          maxLength={AUTO_CHARGE_MAX_AMOUNT_LENGTH}
        />
      </AppScreen>

      <OptionSheet
        open={form.picker !== null}
        title={form.picker === 'model' ? AUTO_CHARGE_COPY.model : AUTO_CHARGE_COPY.brand}
        options={form.options}
        selectedId={form.selectedId}
        loading={form.optionsLoading}
        failed={form.optionsFailed}
        query={form.query}
        onQuery={form.setQuery}
        onRetry={form.retryOptions}
        onPick={form.pick}
        onClose={form.closePicker}
      />
    </>
  );
};

export default AutoChargeVehicleScreen;
