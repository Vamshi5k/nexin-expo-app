import { StyleSheet, View } from 'react-native';

import { Navigation, Zap } from 'lucide-react-native';

import { AppPressable, AppText } from '@/shared/components';

import { useTheme, withAlpha, type Theme } from '@/shared/theme';

import { brand } from '@/core/config';
import { formatRate } from '@/shared/utils/money';

import { CARD_COPY, MAP_COPY } from '../constants/stations.constants';
import type { NearbyStation } from '../types/stations.types';
import { formatDistance } from '../utils/geo';
import { availabilityOf, type Availability } from '../utils/status';

type NearbyRowProps = {
  station: NearbyStation;
  first: boolean;
  last: boolean;
  onPress: (stationId: string) => void;
  onDirections: (station: NearbyStation) => void;
};

const TILE = 40;
const ACTION = 34;

const toneColor = (t: Theme, tone: Availability['tone']) => {
  switch (tone) {
    case 'success':
      return { dot: t.colors.success, ink: t.colors.successText };
    case 'danger':
      return { dot: t.colors.danger, ink: t.colors.textSecondary };
    case 'warning':
      return { dot: t.colors.warning, ink: t.colors.warningText };
    default:
      return { dot: t.colors.textTertiary, ink: t.colors.textSecondary };
  }
};

// One line of a grouped list: icon, name and distance, then "2 free · 60 kW · ₹18.99/kWh".
const NearbyRow = ({ station, first, last, onPress, onDirections }: NearbyRowProps) => {
  const t = useTheme();
  const availability = availabilityOf(station);
  const tone = toneColor(t, availability.tone);
  const free = (station.availableConnectors ?? 0) > 0;
  const state =
    station.totalConnectors !== null && availability.tone !== 'warning'
      ? free
        ? MAP_COPY.freeCount(station.availableConnectors ?? 0)
        : MAP_COPY.full
      : availability.label;
  const meta = [
    station.maxPowerKw !== null ? `${station.maxPowerKw} kW` : null,
    station.pricePerKwhPaise !== null
      ? `${formatRate(station.pricePerKwhPaise)}${CARD_COPY.price}`
      : null,
  ].filter(Boolean);
  const distance =
    station.distanceKm !== null ? formatDistance(station.distanceKm, brand.locale) : null;

  return (
    <View
      style={{
        backgroundColor: t.colors.surfaceRaised,
        borderTopLeftRadius: first ? t.radius.card : 0,
        borderTopRightRadius: first ? t.radius.card : 0,
        borderBottomLeftRadius: last ? t.radius.card : 0,
        borderBottomRightRadius: last ? t.radius.card : 0,
      }}
    >
      <AppPressable
        onPress={() => onPress(station.id)}
        feedback="opacity"
        accessibilityRole="button"
        accessibilityLabel={[station.name, state, distance].filter(Boolean).join(', ')}
        style={[
          styles.row,
          { gap: t.space[3], paddingVertical: t.space[3], paddingHorizontal: t.space[3] },
        ]}
      >
        <View
          style={[
            styles.center,
            {
              width: TILE,
              height: TILE,
              borderRadius: t.radius.pill,
              backgroundColor: withAlpha(free ? t.colors.success : t.colors.textTertiary, 0.12),
            },
          ]}
        >
          <Zap
            color={free ? t.colors.successText : t.colors.textSecondary}
            size={t.icon.meta}
            strokeWidth={2}
            fill={free ? withAlpha(t.colors.success, 0.25) : 'transparent'}
          />
        </View>

        <View
          style={[
            styles.grow,
            {
              gap: t.space[1] / 2,
              alignSelf: 'stretch',
              justifyContent: 'center',
            },
          ]}
        >
          <View style={[styles.row, { gap: t.space[2] }]}>
            <AppText
              variant="subhead"
              numberOfLines={1}
              style={[styles.grow, { fontFamily: t.type.headline.fontFamily }]}
            >
              {station.name}
            </AppText>
            {distance ? (
              <AppText variant="caption" tone="tertiary" tabular>
                {distance}
              </AppText>
            ) : null}
          </View>
          <View style={[styles.row, { gap: t.space[1] + t.space[1] / 2 }]}>
            <View
              style={{
                width: 6,
                height: 6,
                borderRadius: t.radius.pill,
                backgroundColor: tone.dot,
                boxShadow: free ? `0 0 5px 1px ${withAlpha(tone.dot, 0.6)}` : undefined,
              }}
            />
            <AppText
              variant="caption"
              tone="tertiary"
              tabular
              numberOfLines={1}
              style={styles.shrink}
            >
              <AppText
                variant="caption"
                style={{ color: tone.ink, fontFamily: t.type.headline.fontFamily }}
              >
                {state}
              </AppText>
              {meta.length ? `  ·  ${meta.join(' · ')}` : ''}
            </AppText>
          </View>
        </View>

        <AppPressable
          onPress={() => onDirections(station)}
          feedback="scale"
          accessibilityRole="button"
          accessibilityLabel={`${CARD_COPY.directions} ${station.name}`}
          hitSlop={{ top: t.space[1], bottom: t.space[1], left: t.space[1], right: t.space[1] }}
          style={[
            styles.center,
            {
              width: ACTION,
              height: ACTION,
              borderRadius: t.radius.pill,
              backgroundColor: t.colors.surfaceSunken,
            },
          ]}
        >
          <Navigation color={t.colors.accentText} size={14} strokeWidth={2} />
        </AppPressable>
      </AppPressable>

      {last ? null : (
        <View
          style={{
            height: t.layout.hairline,
            marginLeft: t.space[3] * 2 + TILE,
            backgroundColor: t.colors.border,
          }}
        />
      )}
    </View>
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
  grow: {
    flex: 1,
  },
  shrink: {
    flexShrink: 1,
  },
});
