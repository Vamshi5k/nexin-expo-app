import { StyleSheet, View } from 'react-native';

import { ArrowUpRight, Heart } from 'lucide-react-native';

import { AppPressable, AppText } from '@/shared/components';

import { useTheme, withAlpha, type Theme } from '@/shared/theme';

import { brand } from '@/core/config';

import { FAVOURITES_COPY } from '../constants/stations.constants';
import type { FavouriteStation, StationStatus } from '../types/stations.types';
import { formatDistance } from '../utils/geo';
import { initial } from '../utils/nearby';
import { STATUS_LABEL } from '../utils/status';

type FavouriteCardProps = {
  station: FavouriteStation;
  onPress: () => void;
  onRemove: () => void;
  onDirections: () => void;
};

const SOFT = 0.12;
// Same size as the operator logo slot on the Stations card.
const LOGO = 40;

const statusTone = (t: Theme, status: StationStatus) => {
  switch (status) {
    case 'available':
      return { dot: t.colors.success, ink: t.colors.successText };
    case 'unavailable':
      return { dot: t.colors.danger, ink: t.colors.dangerText };
    case 'upcoming':
    case 'maintenance':
      return { dot: t.colors.warning, ink: t.colors.warningText };
    default:
      return { dot: t.colors.textTertiary, ink: t.colors.textSecondary };
  }
};

// A saved station in the Stations card's layout (compact): name, address, the station type and
// the station's initial; then the status in its colour, the filled heart that removes it and a
// dark distance pill that opens directions.
const FavouriteCard = ({ station, onPress, onRemove, onDirections }: FavouriteCardProps) => {
  const t = useTheme();
  const name = station.name || FAVOURITES_COPY.unknownStation;
  const tone = statusTone(t, station.status);
  const label = station.rawStatus || STATUS_LABEL[station.status];

  return (
    <AppPressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[name, station.address, label].filter(Boolean).join(', ')}
      accessibilityHint={FAVOURITES_COPY.open}
      style={{
        gap: t.space[2] + t.space[1] / 2,
        padding: t.space[3],
        borderRadius: t.radius.card,
        borderWidth: t.layout.hairline,
        borderColor: t.colors.borderStrong,
        backgroundColor: t.colors.surfaceRaised,
      }}
    >
      <View style={[styles.top, { gap: t.space[3] }]}>
        <View style={[styles.grow, { gap: t.space[1] + t.space[1] / 2 }]}>
          <View>
            <AppText
              variant="subhead"
              numberOfLines={1}
              style={{ fontFamily: t.type.headline.fontFamily }}
            >
              {name}
            </AppText>
            {station.address ? (
              <AppText variant="caption" tone="secondary" numberOfLines={1}>
                {station.address}
              </AppText>
            ) : null}
          </View>
          {station.stationType ? (
            <View
              style={[
                styles.token,
                {
                  height: t.space[5],
                  paddingHorizontal: t.space[2],
                  borderRadius: t.radius.pill,
                  backgroundColor: t.colors.surfaceSunken,
                },
              ]}
            >
              <AppText variant="caption">{station.stationType}</AppText>
            </View>
          ) : null}
        </View>

        {/* TODO(backend): operator logo; the station's initial until the API sends one. */}
        <View
          style={[
            styles.center,
            {
              width: LOGO,
              height: LOGO,
              borderRadius: t.radius.control,
              borderWidth: t.layout.hairline,
              borderColor: t.colors.border,
              backgroundColor: t.colors.surfaceRaised,
            },
          ]}
        >
          <AppText variant="headline" style={{ color: t.colors.accentText }}>
            {initial(name)}
          </AppText>
        </View>
      </View>

      <View style={[styles.row, { gap: t.space[3] }]}>
        <AppText
          variant="caption"
          numberOfLines={1}
          style={[styles.grow, { fontFamily: t.type.headline.fontFamily, color: tone.ink }]}
        >
          {label}
        </AppText>

        <AppPressable
          onPress={onRemove}
          haptic="light"
          hitSlop={t.space[2]}
          accessibilityRole="button"
          accessibilityLabel={FAVOURITES_COPY.remove(name)}
          accessibilityState={{ selected: true }}
          style={[
            styles.center,
            {
              width: t.space[8],
              height: t.space[8],
              borderRadius: t.radius.pill,
              backgroundColor: withAlpha(t.colors.danger, SOFT),
            },
          ]}
        >
          <Heart
            color={t.colors.danger}
            fill={t.colors.danger}
            size={t.icon.meta}
            strokeWidth={t.icon.stroke}
          />
        </AppPressable>

        {station.coordinates ? (
          <AppPressable
            onPress={onDirections}
            haptic="light"
            hitSlop={t.space[2]}
            accessibilityRole="button"
            accessibilityLabel={FAVOURITES_COPY.directions(name)}
            style={[
              styles.row,
              {
                gap: t.space[1],
                height: t.space[8],
                paddingLeft: t.space[3],
                paddingRight: t.space[2] + t.space[1] / 2,
                borderRadius: t.radius.pill,
                backgroundColor: t.colors.textPrimary,
              },
            ]}
          >
            <AppText
              variant="caption"
              tabular
              style={{ fontFamily: t.type.headline.fontFamily, color: t.colors.surface }}
            >
              {station.distanceKm !== null
                ? formatDistance(station.distanceKm, brand.locale)
                : FAVOURITES_COPY.go}
            </AppText>
            <ArrowUpRight color={t.colors.surface} size={t.icon.meta} strokeWidth={t.icon.stroke} />
          </AppPressable>
        ) : null}
      </View>
    </AppPressable>
  );
};

export default FavouriteCard;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: {
    flex: 1,
  },
  token: {
    alignSelf: 'flex-start',
    justifyContent: 'center',
  },
});
