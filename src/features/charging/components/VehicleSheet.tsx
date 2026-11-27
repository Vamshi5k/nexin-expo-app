import { StyleSheet, View } from 'react-native';

import { Check } from 'lucide-react-native';

import { AppBadge, AppButton, AppPressable, AppSheet, AppText } from '@/shared/components';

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

// Pick the vehicle being charged; the current one has a check. With none, offer to add one.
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
      description={vehicles.length ? undefined : CHARGING_COPY.noVehiclesBody}
    >
      <View style={{ gap: t.space[2] }}>
        {vehicles.map(vehicle => {
          const selected = vehicle.id === selectedId;
          const detail = [
            vehicle.regNo,
            vehicle.capacityKwh ? CHARGING_COPY.battery(vehicle.capacityKwh) : null,
          ]
            .filter(Boolean)
            .join(' · ');
          return (
            <AppPressable
              key={vehicle.id}
              onPress={() => onPick(vehicle)}
              feedback="opacity"
              haptic="selection"
              accessibilityRole="radio"
              accessibilityLabel={`${vehicleTitle(vehicle, vehicle.regNo)}, ${detail}`}
              accessibilityState={{ checked: selected }}
              style={[
                styles.row,
                {
                  gap: t.space[3],
                  padding: t.space[3],
                  borderRadius: t.radius.control,
                  borderWidth: selected ? t.layout.selectedBorder : t.layout.hairline,
                  borderColor: selected ? t.colors.accent : t.colors.border,
                  backgroundColor: t.colors.surfaceRaised,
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
                    {vehicleTitle(vehicle, vehicle.regNo)}
                  </AppText>
                  {vehicle.isPrimary ? <AppBadge label={CHARGING_COPY.primary} /> : null}
                </View>
                <AppText variant="caption" tone="secondary" numberOfLines={1}>
                  {detail}
                </AppText>
              </View>
              {selected ? (
                <Check color={t.colors.accentText} size={t.icon.control} strokeWidth={2} />
              ) : null}
            </AppPressable>
          );
        })}
        <AppButton
          label={CHARGING_COPY.addVehicle}
          variant={vehicles.length ? 'ghost' : 'primary'}
          onPress={onAdd}
        />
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
  grow: {
    flex: 1,
  },
  shrink: {
    flexShrink: 1,
  },
});
