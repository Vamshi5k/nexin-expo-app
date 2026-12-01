import { StyleSheet, View } from 'react-native';

import { ArrowUpRight, Tag, Zap } from 'lucide-react-native';

import { AppPressable, AppText } from '@/shared/components';

import { useTheme, withAlpha, type Theme } from '@/shared/theme';

import { brand } from '@/core/config';
import { formatRate } from '@/shared/utils/money';

import { CARD_COPY } from '../constants/stations.constants';
import type { NearbyStation } from '../types/stations.types';
import { formatDistance } from '../utils/geo';
import { listAvailability } from '../utils/list';
import { initial } from '../utils/nearby';
import type { Availability } from '../utils/status';

type StationListCardProps = {
  station: NearbyStation;
  onPress: (stationId: string) => void;
  onDirections: (station: NearbyStation) => void;
  // Tighter spacing, for the map's nearby sheet and the Stations tab.
  compact?: boolean;
};

type MetaProps = {
  icon: typeof Zap;
  label: string;
};

// Past this many connectors the bar keeps one segment per connector too thin to read.
const MAX_SEGMENTS = 12;
const BAR = 4;
const LOGO = 44;

const toneColors = (t: Theme, tone: Availability['tone']) => {
  switch (tone) {
    case 'success':
      return { dot: t.colors.success, ink: t.colors.successText, soft: t.colors.successSoft };
    case 'danger':
      return { dot: t.colors.danger, ink: t.colors.dangerText, soft: t.colors.dangerSoft };
    case 'warning':
      return { dot: t.colors.warning, ink: t.colors.warningText, soft: t.colors.warningSoft };
    default:
      return {
        dot: t.colors.textTertiary,
        ink: t.colors.textSecondary,
        soft: t.colors.surfaceSunken,
      };
  }
};

const Meta = ({ icon: Icon, label }: MetaProps) => {
  const t = useTheme();

  return (
    <View style={[styles.row, { gap: t.space[1] }]}>
      <Icon color={t.colors.accentText} size={t.icon.meta - 4} strokeWidth={2} />
      <AppText variant="caption" tone="secondary" tabular>
        {label}
      </AppText>
    </View>
  );
};

// One station in a list: the operator tile, name and place with the status pill, power and
// price, then how many connectors are free as a segmented bar and the drive there.
const StationListCard = ({
  station,
  onPress,
  onDirections,
  compact = false,
}: StationListCardProps) => {
  const t = useTheme();
  const availability = listAvailability(station);
  const tone = toneColors(t, availability.tone);
  const km = station.distanceKm;
  const { availableConnectors: free, totalConnectors: total } = station;
  const segments = total !== null && total > 0 ? Math.min(total, MAX_SEGMENTS) : 0;
  // Only a station that really has free connectors lights the bar; a closed one stays grey.
  const lit =
    availability.tone === 'success' && free !== null && total
      ? Math.round((Math.min(free, total) / total) * segments)
      : 0;
  const pad = compact ? t.space[3] + t.space[1] : t.space[4];

  return (
    <AppPressable
      onPress={() => onPress(station.id)}
      accessibilityRole="button"
      accessibilityLabel={`${station.name}, ${availability.label}`}
      style={{
        gap: t.space[3],
        padding: pad,
        borderRadius: t.radius.card,
        borderWidth: t.layout.hairline,
        borderColor: t.colors.border,
        backgroundColor: t.colors.surfaceRaised,
      }}
    >
      <View style={[styles.row, styles.top, { gap: t.space[3] }]}>
        {/* TODO(backend): operator logo; the station's initial until the API sends one. */}
        <View
          style={[
            styles.center,
            {
              width: LOGO,
              height: LOGO,
              borderRadius: t.radius.control,
              backgroundColor: t.colors.accentSoft,
            },
          ]}
        >
          <AppText variant="headline" style={{ color: t.colors.accentText }}>
            {initial(station.name)}
          </AppText>
        </View>

        <View style={[styles.grow, { gap: t.space[1] / 2 }]}>
          <AppText
            variant={compact ? 'subhead' : 'headline'}
            numberOfLines={1}
            style={{ fontFamily: t.type.headline.fontFamily }}
          >
            {station.name}
          </AppText>
          {station.address ? (
            <AppText variant="caption" tone="secondary" numberOfLines={1}>
              {station.address}
            </AppText>
          ) : null}
          {station.maxPowerKw !== null || station.pricePerKwhPaise !== null ? (
            <View style={[styles.row, { gap: t.space[3], marginTop: t.space[1] }]}>
              {station.maxPowerKw !== null ? (
                <Meta icon={Zap} label={`${station.maxPowerKw} kW`} />
              ) : null}
              {station.pricePerKwhPaise !== null ? (
                <Meta
                  icon={Tag}
                  label={`${formatRate(station.pricePerKwhPaise)}${CARD_COPY.price}`}
                />
              ) : null}
            </View>
          ) : null}
        </View>
      </View>

      <View style={{ height: t.layout.hairline, backgroundColor: t.colors.border }} />

      <View style={[styles.row, { gap: t.space[3] }]}>
        <View style={[styles.grow, { gap: t.space[2] }]}>
          <View style={[styles.row, { gap: t.space[2] }]}>
            <View
              style={[
                styles.row,
                {
                  gap: t.space[1] + 2,
                  height: t.space[6],
                  paddingHorizontal: t.space[2] + 2,
                  borderRadius: t.radius.pill,
                  backgroundColor: tone.soft,
                },
              ]}
            >
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: t.radius.pill,
                  backgroundColor: tone.dot,
                }}
              />
              <AppText
                variant="caption"
                numberOfLines={1}
                style={{ fontFamily: t.type.headline.fontFamily, color: tone.ink }}
              >
                {availability.label}
              </AppText>
            </View>
          </View>
          {segments ? (
            <View style={[styles.row, { gap: 3 }]}>
              {Array.from({ length: segments }, (_, index) => (
                <View
                  key={index}
                  style={[
                    styles.grow,
                    {
                      height: BAR,
                      borderRadius: t.radius.pill,
                      backgroundColor:
                        index < lit ? tone.dot : withAlpha(t.colors.textPrimary, 0.08),
                    },
                  ]}
                />
              ))}
            </View>
          ) : null}
        </View>

        <AppPressable
          onPress={() => onDirections(station)}
          haptic="light"
          accessibilityRole="button"
          accessibilityLabel={`${CARD_COPY.directions} ${station.name}`}
          hitSlop={t.space[2]}
          style={[
            styles.row,
            {
              gap: t.space[1],
              height: t.space[8] + t.space[1],
              paddingLeft: km !== null ? t.space[3] + t.space[1] / 2 : t.space[3],
              paddingRight: t.space[3],
              borderRadius: t.radius.pill,
              backgroundColor: t.colors.textPrimary,
            },
          ]}
        >
          {km !== null ? (
            <AppText
              variant="caption"
              tabular
              style={{ fontFamily: t.type.headline.fontFamily, color: t.colors.surface }}
            >
              {formatDistance(km, brand.locale)}
            </AppText>
          ) : null}
          <ArrowUpRight color={t.colors.surface} size={t.icon.meta} strokeWidth={t.icon.stroke} />
        </AppPressable>
      </View>
    </AppPressable>
  );
};

export default StationListCard;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  top: {
    alignItems: 'flex-start',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: {
    flex: 1,
  },
});
