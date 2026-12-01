import { StyleSheet, View } from 'react-native';

import { Car, Check } from 'lucide-react-native';

import {
  AppBadge,
  AppButton,
  AppPressable,
  AppSheet,
  AppSkeleton,
  AppText,
} from '@/shared/components';

import { vehicleTitle, type Vehicle } from '@/features/vehicles';

import { useTheme } from '@/shared/theme';

import { AUTO_CHARGE_COPY } from '../constants/charging.constants';

type AutoChargeSheetProps = {
  open: boolean;
  vehicles: Vehicle[];
  loading: boolean;
  picked: Vehicle | null;
  linking: boolean;
  onPick: (vehicle: Vehicle) => void;
  onAddNew: () => void;
  onConfirm: () => void;
  onClose: () => void;
};

type CarOptionProps = {
  vehicle: Vehicle;
  selected: boolean;
  onPress: () => void;
};

const CarOption = ({ vehicle, selected, onPress }: CarOptionProps) => {
  const t = useTheme();

  return (
    <AppPressable
      onPress={onPress}
      feedback="opacity"
      haptic="selection"
      accessibilityRole="radio"
      accessibilityLabel={`${vehicleTitle(vehicle, vehicle.regNo)}, ${vehicle.regNo}`}
      accessibilityState={{ checked: selected }}
      style={[
        styles.row,
        {
          gap: t.space[3],
          padding: t.space[3],
          borderRadius: t.radius.card,
          borderWidth: t.layout.selectedBorder,
          borderColor: selected ? t.colors.accent : t.colors.border,
          backgroundColor: selected ? t.colors.accentSoft : t.colors.surfaceRaised,
        },
      ]}
    >
      <View style={[styles.grow, { gap: t.space[1] / 2 }]}>
        <View style={[styles.row, { gap: t.space[2] }]}>
          <AppText
            variant="subhead"
            numberOfLines={1}
            style={[styles.shrink, { fontFamily: t.type.headline.fontFamily }]}
          >
            {vehicle.brandName || vehicleTitle(vehicle, vehicle.regNo)}
          </AppText>
          {selected ? <AppBadge label={AUTO_CHARGE_COPY.selected} /> : null}
        </View>
        {vehicle.modelName ? (
          <AppText variant="caption" tone="secondary" numberOfLines={1}>
            {vehicle.modelName}
          </AppText>
        ) : null}
        <View style={[styles.row, { gap: t.space[2] }]}>
          <AppText variant="caption" tone="secondary" tabular>
            {vehicle.regNo}
          </AppText>
          {vehicle.autoCharge ? <AppBadge label={AUTO_CHARGE_COPY.autoCharge} /> : null}
        </View>
      </View>
      {selected ? <Check color={t.colors.accentText} size={t.icon.meta} strokeWidth={2.5} /> : null}
    </AppPressable>
  );
};

// Pick one of the driver's vehicles to take the MAC the charger read (old AddAutoCharge sheet).
const AutoChargeSheet = ({
  open,
  vehicles,
  loading,
  picked,
  linking,
  onPick,
  onAddNew,
  onConfirm,
  onClose,
}: AutoChargeSheetProps) => {
  const t = useTheme();

  const list = () => {
    if (loading) {
      return (
        <View testID="auto-charge-loading" style={{ gap: t.space[2] }}>
          <AppSkeleton height={t.space[12] + t.space[4]} radius={t.radius.card} />
          <AppSkeleton height={t.space[12] + t.space[4]} radius={t.radius.card} />
        </View>
      );
    }
    if (!vehicles.length) {
      return (
        <View style={[styles.center, { gap: t.space[2], paddingVertical: t.space[4] }]}>
          <Car color={t.colors.textTertiary} size={t.icon.control} strokeWidth={t.icon.stroke} />
          <AppText variant="subhead" style={{ fontFamily: t.type.headline.fontFamily }}>
            {AUTO_CHARGE_COPY.emptyTitle}
          </AppText>
          <AppText variant="caption" tone="secondary">
            {AUTO_CHARGE_COPY.emptyBody}
          </AppText>
        </View>
      );
    }

    return vehicles.map(vehicle => (
      <CarOption
        key={vehicle.id}
        vehicle={vehicle}
        selected={vehicle.id === picked?.id}
        onPress={() => onPick(vehicle)}
      />
    ));
  };

  return (
    <AppSheet
      open={open}
      onClose={onClose}
      title={AUTO_CHARGE_COPY.sheetTitle}
      description={AUTO_CHARGE_COPY.sheetBody}
    >
      <View style={{ gap: t.space[2] }}>{list()}</View>

      <AppText variant="caption" tone="secondary" numberOfLines={1}>
        {picked
          ? [picked.brandName, picked.modelName].filter(Boolean).join(' ')
          : AUTO_CHARGE_COPY.noneSelected}
      </AppText>

      <View style={[styles.row, { gap: t.space[2] }]}>
        <AppButton
          label={AUTO_CHARGE_COPY.addNew}
          variant="secondary"
          onPress={onAddNew}
          style={styles.grow}
        />
        <AppButton
          label={AUTO_CHARGE_COPY.confirm}
          onPress={onConfirm}
          loading={linking}
          disabled={!picked}
          style={styles.grow}
        />
      </View>
    </AppSheet>
  );
};

export default AutoChargeSheet;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  center: {
    alignItems: 'center',
  },
  grow: {
    flex: 1,
  },
  shrink: {
    flexShrink: 1,
  },
});
