import { StyleSheet, View } from 'react-native';

import { ArrowUpRight, Zap } from 'lucide-react-native';

import { AppPressable, AppText } from '@/shared/components';

import { useTheme, withAlpha, type Theme } from '@/shared/theme';

import { brand } from '@/core/config';
import { formatRate } from '@/shared/utils/money';

import { CARD_COPY } from '../constants/stations.constants';
import type { NearbyStation } from '../types/stations.types';
import { formatDistance } from '../utils/geo';
import { availabilityOf, type Availability } from '../utils/status';

type NearbyRowProps = {
  station: NearbyStation;
  onPress: (stationId: string) => void;
  onDirections: (station: NearbyStation) => void;
};

const TILE = 48;
const SOFT = 0.14;

const toneColors = (t: Theme, tone: Availability['tone']) => {
  switch (tone) {
    case 'success':
      return { dot: t.colors.success, ink: t.colors.successText };
    case 'danger':
      return { dot: t.colors.danger, ink: t.colors.dangerText };
    case 'warning':
      return { dot: t.colors.warning, ink: t.colors.warningText };
    default:
      return { dot: t.colors.textTertiary, ink: t.colors.textSecondary };
  }
};

const NearbyRow = ({ station, onPress, onDirections }: NearbyRowProps) => {
  const t = useTheme();
  const availability = availabilityOf(station);
  const tone = toneColors(t, availability.tone);
  const free =
    station.totalConnectors !== null
      ? `${Math.max(0, station.availableConnectors ?? 0)}/${station.totalConnectors}`
      : null;
  const specs = [
    station.maxPowerKw !== null ? `${station.maxPowerKw} kW` : null,
    station.pricePerKwhPaise !== null
      ? `${formatRate(station.pricePerKwhPaise)}${CARD_COPY.price}`
      : null,
  ]
    .filter(Boolean)
    .join(' · ');
  const distance =
    station.distanceKm !== null ? formatDistance(station.distanceKm, brand.locale) : null;

  return (
    <AppPressable
      onPress={() => onPress(station.id)}
      feedback="opacity"
      accessibilityRole="button"
      accessibilityLabel={[station.name, availability.label, distance].filter(Boolean).join(', ')}
      style={[
        styles.row,
        {
          gap: t.space[3],
          padding: t.space[3],
          borderRadius: t.radius.card,
          borderWidth: t.layout.hairline,
          borderColor: t.colors.border,
          backgroundColor: t.colors.surfaceRaised,
        },
      ]}
    >
      <View
        style={[
          styles.center,
          {
            width: TILE,
            height: TILE,
            borderRadius: t.radius.control,
            backgroundColor: withAlpha(tone.dot, SOFT),
          },
        ]}
      >
        {free ? (
          <AppText
            variant="caption"
            tabular
            style={{ color: tone.ink, fontFamily: t.type.headline.fontFamily }}
          >
            {free}
          </AppText>
        ) : (
          <Zap color={tone.ink} size={t.icon.meta} strokeWidth={t.icon.stroke} />
        )}
        <View
          style={[
            styles.dot,
            {
              width: t.space[2],
              height: t.space[2],
              borderRadius: t.radius.pill,
              borderColor: t.colors.surfaceRaised,
              backgroundColor: tone.dot,
              boxShadow: `0 0 6px 1px ${withAlpha(tone.dot, 0.6)}`,
            },
          ]}
        />
      </View>

      <View style={[styles.grow, { gap: t.space[1] / 2 }]}>
        <AppText
          variant="subhead"
          numberOfLines={1}
          style={{ fontFamily: t.type.headline.fontFamily }}
        >
          {station.name}
        </AppText>
        <AppText variant="caption" tone="secondary" numberOfLines={1}>
          {station.address}
        </AppText>
        <View style={[styles.row, { gap: t.space[2] }]}>
          <AppText
            variant="caption"
            numberOfLines={1}
            style={{ color: tone.ink, fontFamily: t.type.headline.fontFamily }}
          >
            {availability.label}
          </AppText>
          {specs ? (
            <AppText
              variant="caption"
              tone="tertiary"
              tabular
              numberOfLines={1}
              style={styles.shrink}
            >
              {specs}
            </AppText>
          ) : null}
        </View>
      </View>

      {distance ? (
        <AppPressable
          onPress={() => onDirections(station)}
          feedback="scale"
          accessibilityRole="button"
          accessibilityLabel={`${CARD_COPY.directions} ${station.name}`}
          style={[
            styles.row,
            {
              gap: t.space[1],
              height: t.space[8],
              paddingHorizontal: t.space[3],
              borderRadius: t.radius.pill,
              backgroundColor: t.colors.textPrimary,
            },
          ]}
        >
          <AppText
            variant="caption"
            tabular
            style={{ color: t.colors.surface, fontFamily: t.type.headline.fontFamily }}
          >
            {distance}
          </AppText>
          <ArrowUpRight color={t.colors.surface} size={14} strokeWidth={2} />
        </AppPressable>
      ) : null}
    </AppPressable>
  );
};

export default NearbyRow;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    top: -2,
    right: -2,
    borderWidth: 2,
  },
  grow: {
    flex: 1,
  },
  shrink: {
    flexShrink: 1,
  },
});
