import { StyleSheet, View } from 'react-native';

import { Car } from 'lucide-react-native';

import { AppConnectorIcon, AppPressable, AppText } from '@/shared/components';

import { useTheme, withAlpha } from '@/shared/theme';

import { brand } from '@/core/config';

import type { NearbyStation } from '../types/stations.types';
import { formatDistance } from '../utils/geo';
import { initial } from '../utils/nearby';
import { availabilityOf } from '../utils/status';

type NearbyRowProps = {
  station: NearbyStation;
  onPress: (stationId: string) => void;
};

const LOGO = 48;
const PLUG = 22;

const NearbyRow = ({ station, onPress }: NearbyRowProps) => {
  const t = useTheme();
  const availability = availabilityOf(station);
  const free = availability.tone === 'success';
  const statusInk = free ? t.colors.successText : t.colors.textTertiary;
  const badge = free ? t.colors.success : t.colors.danger;
  const distance =
    station.distanceKm !== null ? formatDistance(station.distanceKm, brand.locale) : null;
  const plugs = station.connectorTypes.join(' · ');
  const power = station.maxPowerKw !== null ? `(${station.maxPowerKw} kW)` : null;
  const count =
    station.totalConnectors !== null
      ? `${Math.max(0, station.availableConnectors ?? 0)}/${station.totalConnectors}`
      : null;

  return (
    <AppPressable
      onPress={() => onPress(station.id)}
      feedback="opacity"
      accessibilityRole="button"
      accessibilityLabel={[station.name, availability.label, distance, count && `${count} free`]
        .filter(Boolean)
        .join(', ')}
      style={{
        gap: t.space[3],
        padding: t.space[4],
        borderRadius: t.radius.card,
        borderWidth: t.layout.hairline,
        borderColor: t.colors.border,
        backgroundColor: t.colors.surfaceRaised,
      }}
    >
      <View style={[styles.top, { gap: t.space[3] }]}>
        <View style={[styles.grow, { gap: t.space[1] / 2 }]}>
          <AppText
            variant="subhead"
            numberOfLines={1}
            style={{ fontFamily: t.type.headline.fontFamily }}
          >
            {station.name}
          </AppText>
          <View style={[styles.row, { gap: t.space[2] }]}>
            <AppText
              variant="caption"
              style={{ color: statusInk, fontFamily: t.type.headline.fontFamily }}
            >
              {availability.label}
            </AppText>
            {distance ? (
              <View style={[styles.row, { gap: t.space[1] }]}>
                <Car color={t.colors.textTertiary} size={13} strokeWidth={2} />
                <AppText variant="caption" tone="secondary" tabular>
                  {distance}
                </AppText>
              </View>
            ) : null}
          </View>
          {station.address ? (
            <AppText variant="caption" tone="tertiary" numberOfLines={1}>
              {station.address}
            </AppText>
          ) : null}
        </View>

        {/* TODO(backend): operator logo; the initial until the API sends one. */}
        <View
          style={[
            styles.center,
            {
              width: LOGO,
              height: LOGO,
              borderRadius: t.radius.control,
              borderWidth: t.layout.hairline,
              borderColor: t.colors.border,
              backgroundColor: t.colors.accentSoft,
            },
          ]}
        >
          <AppText variant="title3" style={{ color: t.colors.accentText }}>
            {initial(station.name)}
          </AppText>
        </View>
      </View>

      <View
        style={[
          styles.row,
          {
            gap: t.space[2],
            paddingTop: t.space[3],
            borderTopWidth: t.layout.hairline,
            borderTopColor: t.colors.border,
          },
        ]}
      >
        {station.connectorTypes[0] ? (
          <AppConnectorIcon type={station.connectorTypes[0]} size={PLUG} available={free} />
        ) : null}
        <AppText variant="caption" numberOfLines={1} style={styles.grow}>
          <AppText variant="caption" style={{ fontFamily: t.type.headline.fontFamily }}>
            {plugs}
          </AppText>
          {power ? `  ${power}` : ''}
        </AppText>
        {count ? (
          <View
            style={{
              paddingHorizontal: t.space[2] + t.space[1] / 2,
              paddingVertical: t.space[1] / 2,
              borderRadius: t.radius.pill,
              backgroundColor: withAlpha(badge, 0.14),
            }}
          >
            <AppText
              variant="caption"
              tabular
              style={{
                color: free ? t.colors.successText : t.colors.dangerText,
                fontFamily: t.type.headline.fontFamily,
              }}
            >
              {count}
            </AppText>
          </View>
        ) : null}
      </View>
    </AppPressable>
  );
};

export default NearbyRow;

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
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
