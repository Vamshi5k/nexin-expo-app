import { useCallback, useEffect, useState } from 'react';
import { Keyboard } from 'react-native';

import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useForm, useWatch } from 'react-hook-form';

import { vehiclesApi } from '@/features/vehicles';

import { getErrorMessage } from '@/core/api';
import { useAction, useRequest } from '@/core/request';
import { toast } from '@/shared/utils/toast';

import { chargingApi } from '../api/charging.api';
import { AUTO_CHARGE_COPY, CHARGING_HREF } from '../constants/charging.constants';
import { autoChargeSchema, matchVehicle, type AutoChargeForm } from '../utils/autoCharge';

export type PickerKind = 'brand' | 'model';

const noModels = async () => [];

// Auto Charge Vehicle (BLUEPRINT C6), as in the old app: brand, model, MAC, plate and max
// amount, saved onto the driver's vehicle of that model. Unlike the old app it never sends a
// request without a vehicle: a model the driver doesn't own is stopped with a message.
export const useAutoChargeVehicle = (macId: string) => {
  const brands = useRequest(vehiclesApi.getBrands);
  const vehicles = useRequest(vehiclesApi.getVehicles);
  const link = useAction(chargingApi.linkAutoCharge);
  const [picker, setPicker] = useState<PickerKind | null>(null);
  const [query, setQuery] = useState('');

  const form = useForm<AutoChargeForm>({
    resolver: zodResolver(autoChargeSchema),
    defaultValues: { brandId: '', modelId: '', macId, regNo: '', maxAmount: '' },
    mode: 'onSubmit',
  });
  const { brandId, modelId } = useWatch({ control: form.control });

  const loadModels = useCallback(
    () => (brandId ? vehiclesApi.getModels(brandId) : noModels()),
    [brandId],
  );
  const models = useRequest(loadModels, { enabled: !!brandId });

  useEffect(() => {
    if (brands.error) toast.error(AUTO_CHARGE_COPY.brandsError);
  }, [brands.error]);

  useEffect(() => {
    if (models.error) toast.error(AUTO_CHARGE_COPY.modelsError);
  }, [models.error]);

  useEffect(() => {
    if (vehicles.error) toast.error(AUTO_CHARGE_COPY.vehiclesError);
  }, [vehicles.error]);

  const openPicker = (kind: PickerKind) => {
    if (kind === 'model' && !brandId) return;

    Keyboard.dismiss();
    setQuery('');
    setPicker(kind);
  };

  const pickBrand = (id: string) => {
    setPicker(null);
    if (id === brandId) return;

    form.setValue('brandId', id, { shouldValidate: form.formState.isSubmitted });
    form.setValue('modelId', '');
  };

  // A model the driver already owns fills in that vehicle's plate and max amount (old app rule).
  const pickModel = (id: string) => {
    setPicker(null);
    form.setValue('modelId', id, { shouldValidate: form.formState.isSubmitted });

    const owned = matchVehicle(vehicles.data ?? [], id, '');
    if (!owned) return;
    if (!form.getValues('regNo').trim()) form.setValue('regNo', owned.regNo);
    if (!form.getValues('maxAmount').trim() && owned.maxAmountRupees !== null) {
      form.setValue('maxAmount', String(owned.maxAmountRupees));
    }
  };

  const save = async (values: AutoChargeForm) => {
    if (link.isPending) return;

    const vehicle = matchVehicle(vehicles.data ?? [], values.modelId, values.regNo);
    if (!vehicle) {
      toast.error(AUTO_CHARGE_COPY.noVehicle);
      return;
    }

    try {
      await link.run(vehicle.id, {
        modelId: values.modelId,
        regNo: values.regNo,
        macId: values.macId,
        maxAmountRupees: values.maxAmount ? Number(values.maxAmount) : null,
      });
    } catch (error) {
      toast.error(getErrorMessage(error));
      return;
    }

    toast.success(AUTO_CHARGE_COPY.enabled);
    if (router.canGoBack()) router.back();
    else router.replace(CHARGING_HREF.map);
  };

  const brandName = brands.data?.find(item => item.id === brandId)?.name ?? null;
  const modelName = models.data?.find(item => item.id === modelId)?.name ?? null;

  return {
    control: form.control,
    brandName,
    modelName,
    brandError: form.formState.errors.brandId?.message,
    modelError: form.formState.errors.modelId?.message,
    hasBrand: !!brandId,
    picker,
    query,
    setQuery,
    options: picker === 'brand' ? (brands.data ?? []) : (models.data ?? []),
    optionsLoading: picker === 'brand' ? brands.loading : models.loading,
    optionsFailed: picker === 'brand' ? !!brands.error : !!models.error,
    retryOptions: () => void (picker === 'brand' ? brands.refetch() : models.refetch()),
    selectedId: picker === 'brand' ? (brandId ?? '') : (modelId ?? ''),
    openPicker,
    closePicker: () => setPicker(null),
    pick: (id: string) => (picker === 'brand' ? pickBrand(id) : pickModel(id)),
    saving: link.isPending,
    submit: () => {
      Keyboard.dismiss();
      void form.handleSubmit(save)();
    },
  };
};
