import { StyleSheet, View } from 'react-native';

import { Car, Check, Plus } from 'lucide-react-native';

import { AppBadge, AppPressable, AppSheet, AppText } from '@/shared/components';

import { vehicleTitle, type Vehicle } from '@/features/vehicles';

import { useTheme } from '@/shared/theme';

import { CHARGING_COPY } from '../constants/charging.constants';

type VehicleSheetProps = {
  open: boolean;
  vehicles: Vehicle[];
  selectedId: string | null;
  onPick: (vehicle: Vehicle) => void;
  onAdd: () => void;
  onClose: () => void;
};

type VehicleOptionProps = {
  vehicle: Vehicle;
  selected: boolean;
  onPress: () => void;
};

const RADIO = 22;

// One vehicle: the car on a soft tile, its name (with Primary) over the plate and battery, and a
// radio on the right that fills with a check when picked.
const VehicleOption = ({ vehicle, selected, onPress }: VehicleOptionProps) => {
  const t = useTheme();
  const title = vehicleTitle(vehicle, vehicle.regNo);
  const detail = [
    vehicle.regNo,
    vehicle.capacityKwh ? CHARGING_COPY.battery(vehicle.capacityKwh) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <AppPressable
      onPress={onPress}
      feedback="opacity"
      haptic="selection"
      accessibilityRole="radio"
      accessibilityLabel={`${title}, ${detail}`}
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
      <View
        style={[
          styles.center,
          {
            width: t.space[12],
            height: t.space[12],
            borderRadius: t.radius.control,
            backgroundColor: selected ? t.colors.surfaceRaised : t.colors.accentSoft,
          },
        ]}
      >
        <Car color={t.colors.accentText} size={t.icon.control} strokeWidth={t.icon.stroke} />
      </View>

      <View style={[styles.grow, { gap: t.space[1] / 2 }]}>
        <View style={[styles.row, { gap: t.space[2] }]}>
          <AppText
            variant="subhead"
            numberOfLines={1}
            style={[styles.shrink, { fontFamily: t.type.headline.fontFamily }]}
          >
            {title}
          </AppText>
          {vehicle.isPrimary ? <AppBadge label={CHARGING_COPY.primary} /> : null}
        </View>
        <AppText variant="caption" tone="secondary" numberOfLines={1}>
          {detail}
        </AppText>
      </View>

      <View
        style={[
          styles.center,
          {
            width: RADIO,
            height: RADIO,
            borderRadius: t.radius.pill,
            borderWidth: selected ? 0 : 1.5,
            borderColor: t.colors.borderStrong,
            backgroundColor: selected ? t.colors.accent : 'transparent',
          },
        ]}
      >
        {selected ? <Check color={t.colors.onAccent} size={14} strokeWidth={3} /> : null}
      </View>
    </AppPressable>
  );
};

// Pick the vehicle being charged, with a dashed row at the end to add another.
const VehicleSheet = ({
  open,
  vehicles,
  selectedId,
  onPick,
  onAdd,
  onClose,
}: VehicleSheetProps) => {
  const t = useTheme();

  return (
    <AppSheet
      open={open}
      onClose={onClose}
      title={CHARGING_COPY.selectVehicle}
      description={vehicles.length ? CHARGING_COPY.selectVehicleBody : CHARGING_COPY.noVehiclesBody}
    >
      <View style={{ gap: t.space[2] }}>
        {vehicles.map(vehicle => (
          <VehicleOption
            key={vehicle.id}
            vehicle={vehicle}
            selected={vehicle.id === selectedId}
            onPress={() => onPick(vehicle)}
          />
        ))}

        <AppPressable
          onPress={onAdd}
          feedback="opacity"
          accessibilityRole="button"
          accessibilityLabel={CHARGING_COPY.addVehicle}
          style={[
            styles.row,
            styles.centerRow,
            {
              gap: t.space[2],
              minHeight: t.layout.minTouch + t.space[2],
              borderRadius: t.radius.card,
              borderWidth: 1.5,
              borderStyle: 'dashed',
              borderColor: t.colors.borderStrong,
            },
          ]}
        >
          <Plus color={t.colors.accentText} size={t.icon.meta} strokeWidth={2} />
          <AppText
            variant="subhead"
            style={{ color: t.colors.accentText, fontFamily: t.type.headline.fontFamily }}
          >
            {CHARGING_COPY.addVehicle}
          </AppText>
        </AppPressable>
      </View>
    </AppSheet>
  );
};

export default VehicleSheet;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  centerRow: {
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: {
    flex: 1,
  },
  shrink: {
    flexShrink: 1,
  },
});
