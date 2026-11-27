import { StyleSheet, View } from 'react-native';

import { Car, ChevronRight, Plus } from 'lucide-react-native';

import { AppPressable, AppSkeleton, AppText } from '@/shared/components';

import { vehicleTitle, type Vehicle } from '@/features/vehicles';

import { useTheme } from '@/shared/theme';

import { CHARGING_COPY } from '../constants/charging.constants';

type VehicleRowProps = {
  vehicle: Vehicle | null;
  loading: boolean;
  onPress: () => void;
};

// The vehicle being charged, shown in the body (the old app hid it in the header): its name over
// the plate and battery size, tapping opens the picker. Without one it offers to add one.
const VehicleRow = ({ vehicle, loading, onPress }: VehicleRowProps) => {
  const t = useTheme();
  const Icon = vehicle || loading ? Car : Plus;
  const title = vehicle ? vehicleTitle(vehicle, vehicle.regNo) : CHARGING_COPY.noVehicle;
  const detail = vehicle
    ? [vehicle.regNo, vehicle.capacityKwh ? CHARGING_COPY.battery(vehicle.capacityKwh) : null]
        .filter(Boolean)
        .join(' · ')
    : CHARGING_COPY.noVehicleHint;

  return (
    <AppPressable
      onPress={onPress}
      disabled={loading}
      feedback="opacity"
      accessibilityRole="button"
      accessibilityLabel={`${CHARGING_COPY.vehicle}, ${title}, ${detail}`}
      accessibilityHint={vehicle ? CHARGING_COPY.changeVehicle : undefined}
      style={[
        styles.row,
        {
          gap: t.space[3],
          padding: t.space[3],
          borderRadius: t.radius.card,
          borderWidth: t.layout.hairline,
          borderColor: t.colors.borderStrong,
          backgroundColor: t.colors.surfaceRaised,
        },
      ]}
    >
      <View
        style={[
          styles.center,
          {
            width: t.space[10],
            height: t.space[10],
            borderRadius: t.radius.control,
            backgroundColor: t.colors.accentSoft,
          },
        ]}
      >
        <Icon color={t.colors.accentText} size={t.icon.control} strokeWidth={t.icon.stroke} />
      </View>
      <View style={[styles.grow, { gap: t.space[1] / 2 }]}>
        {loading ? (
          <>
            <AppSkeleton width={t.space[12] * 2} height={t.space[3]} />
            <AppSkeleton width={t.space[12] * 3} height={t.space[2] + t.space[1]} />
          </>
        ) : (
          <>
            <AppText
              variant="subhead"
              numberOfLines={1}
              style={{ fontFamily: t.type.headline.fontFamily }}
            >
              {title}
            </AppText>
            <AppText variant="caption" tone="secondary" numberOfLines={1}>
              {detail}
            </AppText>
          </>
        )}
      </View>
      <ChevronRight color={t.colors.textTertiary} size={t.icon.meta} strokeWidth={t.icon.stroke} />
    </AppPressable>
  );
};

export default VehicleRow;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: {
    flex: 1,
  },
});
