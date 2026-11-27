import { useEffect, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import BottomSheet, {
  BottomSheetFlatList,
  type BottomSheetBackgroundProps,
} from '@gorhom/bottom-sheet';
import { ArrowUpRight, MapPinOff } from 'lucide-react-native';

import { AppEmptyState, AppGlass, AppPressable, AppSkeleton, AppText } from '@/shared/components';

import NearbyRow from './NearbyRow';

import { useTheme, withAlpha, type Theme } from '@/shared/theme';

import { brand } from '@/core/config';

import { MAP_COPY } from '../constants/stations.constants';
import type { NearbyStation } from '../types/stations.types';
import { formatDistance } from '../utils/geo';
import { availabilityOf } from '../utils/status';

type NearbySheetProps = {
  stations: NearbyStation[];
  loading: boolean;
  hasFilters: boolean;
  // Snaps back to the header, e.g. when a pin is picked on the map.
  collapsed: boolean;
  topInset: number;
  bottomInset: number;
  onExpand: () => void;
  onPressStation: (stationId: string) => void;
  onDirections: (station: NearbyStation) => void;
  onViewAll: () => void;
  onClearFilters: () => void;
};

const SKELETONS = 4;
const BUTTON = 40;

export const nearbySheetPeek = (t: Theme) => t.space[12] * 2;

// Android has no glass, so it gets the page grey and the white list stands out on it.
const SheetBackground = ({ style }: BottomSheetBackgroundProps) => {
  const t = useTheme();
  if (Platform.OS !== 'android') return <AppGlass radius={t.radius.sheet} style={style} />;
  return (
    <View
      style={[
        style,
        {
          borderRadius: t.radius.sheet,
          borderWidth: t.layout.hairline,
          borderColor: t.colors.borderStrong,
          backgroundColor: t.colors.bg,
        },
      ]}
    />
  );
};

const NearbySheet = ({
  stations,
  loading,
  hasFilters,
  collapsed,
  topInset,
  bottomInset,
  onExpand,
  onPressStation,
  onDirections,
  onViewAll,
  onClearFilters,
}: NearbySheetProps) => {
  const t = useTheme();
  const ref = useRef<BottomSheet>(null);
  const free = stations.filter(station => availabilityOf(station).tone === 'success').length;
  const closest = stations[0];
  const waiting = loading && !stations.length;

  useEffect(() => {
    if (collapsed) ref.current?.snapToIndex(0);
  }, [collapsed]);

  const live = free > 0 ? t.colors.success : t.colors.textTertiary;
  const summary = () => {
    if (waiting) return MAP_COPY.nearbyLoading;
    if (!closest) return MAP_COPY.emptyTitle;
    return closest.distanceKm !== null
      ? MAP_COPY.closest(closest.name, formatDistance(closest.distanceKm, brand.locale))
      : MAP_COPY.nearbyCount(stations.length);
  };

  const empty = () => {
    if (loading) {
      return (
        <View style={{ gap: t.space[2] }}>
          {Array.from({ length: SKELETONS }, (_, index) => (
            <AppSkeleton key={index} height={t.space[12] + t.space[6]} radius={t.radius.card} />
          ))}
        </View>
      );
    }
    return (
      <AppEmptyState
        icon={MapPinOff}
        title={MAP_COPY.emptyTitle}
        description={hasFilters ? MAP_COPY.emptyFiltered : undefined}
        actionLabel={hasFilters ? MAP_COPY.clearFilters : undefined}
        onAction={hasFilters ? onClearFilters : undefined}
      />
    );
  };

  return (
    <BottomSheet
      ref={ref}
      index={0}
      snapPoints={[nearbySheetPeek(t), '50%', '100%']}
      enableDynamicSizing={false}
      topInset={topInset}
      bottomInset={bottomInset}
      onChange={index => index > 0 && onExpand()}
      backgroundComponent={SheetBackground}
      handleIndicatorStyle={{
        width: t.space[8] + t.space[1],
        height: t.space[1] + 1,
        backgroundColor: t.colors.borderStrong,
      }}
      style={{ boxShadow: `0 -8px 24px ${withAlpha(t.colors.textPrimary, 0.1)}` }}
    >
      <View
        style={[
          styles.header,
          {
            gap: t.space[3],
            paddingHorizontal: t.layout.screenPadding,
            paddingBottom: t.space[4],
          },
        ]}
      >
        <View style={[styles.grow, { gap: t.space[1] }]}>
          <View style={[styles.row, { gap: t.space[2] }]}>
            <AppText
              variant="headline"
              accessibilityRole="header"
              style={{ fontFamily: t.type.headline.fontFamily }}
            >
              {MAP_COPY.nearbyTitle}
            </AppText>
            {!waiting && stations.length ? (
              <View
                accessible
                accessibilityLabel={free ? MAP_COPY.freeNow(free) : MAP_COPY.noneFree}
                style={[
                  styles.row,
                  {
                    gap: t.space[1] + t.space[1] / 2,
                    paddingHorizontal: t.space[2],
                    paddingVertical: t.space[1] / 2,
                    borderRadius: t.radius.pill,
                    backgroundColor: withAlpha(live, 0.14),
                  },
                ]}
              >
                <View
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: t.radius.pill,
                    backgroundColor: live,
                    boxShadow: `0 0 6px 1px ${withAlpha(live, 0.7)}`,
                  }}
                />
                <AppText
                  variant="caption"
                  tabular
                  style={{
                    color: free ? t.colors.successText : t.colors.textSecondary,
                    fontFamily: t.type.headline.fontFamily,
                  }}
                >
                  {free ? MAP_COPY.freeNow(free) : MAP_COPY.noneFree}
                </AppText>
              </View>
            ) : null}
          </View>
          <AppText variant="caption" tone="secondary" numberOfLines={1}>
            {summary()}
          </AppText>
        </View>
        <AppPressable
          onPress={onViewAll}
          feedback="scale"
          accessibilityRole="link"
          accessibilityLabel={MAP_COPY.viewAll}
          style={[
            styles.button,
            {
              borderRadius: t.radius.pill,
              borderWidth: t.layout.hairline,
              borderColor: t.colors.borderStrong,
              backgroundColor: t.colors.surfaceRaised,
            },
          ]}
        >
          <ArrowUpRight
            color={t.colors.textPrimary}
            size={t.icon.control}
            strokeWidth={t.icon.stroke}
          />
        </AppPressable>
      </View>

      <BottomSheetFlatList
        data={stations}
        keyExtractor={(station: NearbyStation) => station.id}
        renderItem={({ item, index }: { item: NearbyStation; index: number }) => (
          <NearbyRow
            station={item}
            first={index === 0}
            last={index === stations.length - 1}
            onPress={onPressStation}
            onDirections={onDirections}
          />
        )}
        ListEmptyComponent={empty()}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: t.layout.screenPadding,
          // The sheet runs behind the floating tab bar.
          paddingBottom: bottomInset + t.space[4],
        }}
      />
    </BottomSheet>
  );
};

export default NearbySheet;

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  grow: {
    flex: 1,
  },
  button: {
    width: BUTTON,
    height: BUTTON,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
