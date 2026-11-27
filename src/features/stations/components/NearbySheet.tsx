import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import BottomSheet, { BottomSheetFlatList } from '@gorhom/bottom-sheet';
import { MapPinOff } from 'lucide-react-native';

import { AppEmptyState, AppPressable, AppSkeleton, AppText } from '@/shared/components';

import StationListCard from './StationListCard';

import { useTheme, type Theme } from '@/shared/theme';

import { MAP_COPY } from '../constants/stations.constants';
import type { NearbyStation } from '../types/stations.types';

type NearbySheetProps = {
  stations: NearbyStation[];
  loading: boolean;
  hasFilters: boolean;
  // Snaps back to the header, e.g. when a pin is picked on the map.
  collapsed: boolean;
  topInset: number;
  bottomInset: number;
  isFavourite: (stationId: string) => boolean;
  onExpand: () => void;
  onPressStation: (stationId: string) => void;
  onToggleFavourite: (stationId: string) => void;
  onDirections: (station: NearbyStation) => void;
  onViewAll: () => void;
  onClearFilters: () => void;
};

const SKELETONS = 3;

export const nearbySheetPeek = (t: Theme) => t.space[12] + t.space[8] + t.space[1];

const NearbySheet = ({
  stations,
  loading,
  hasFilters,
  collapsed,
  topInset,
  bottomInset,
  isFavourite,
  onExpand,
  onPressStation,
  onToggleFavourite,
  onDirections,
  onViewAll,
  onClearFilters,
}: NearbySheetProps) => {
  const t = useTheme();
  const ref = useRef<BottomSheet>(null);
  const count = stations.length;

  useEffect(() => {
    if (collapsed) ref.current?.snapToIndex(0);
  }, [collapsed]);

  const empty = () => {
    if (loading) {
      return (
        <View style={{ gap: t.space[3] }}>
          {Array.from({ length: SKELETONS }, (_, index) => (
            <AppSkeleton key={index} height={t.space[12] * 3} radius={t.radius.card} />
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
      backgroundStyle={{
        borderRadius: t.radius.sheet,
        backgroundColor: t.colors.bg,
        borderWidth: t.layout.hairline,
        borderColor: t.colors.borderStrong,
      }}
      handleIndicatorStyle={{ backgroundColor: t.colors.borderStrong, width: t.space[10] }}
      style={{ boxShadow: `0 -4px 16px rgba(0, 0, 0, 0.08)` }}
    >
      <View
        style={[
          styles.header,
          { gap: t.space[3], paddingHorizontal: t.layout.screenPadding, paddingBottom: t.space[3] },
        ]}
      >
        <View style={[styles.grow, { gap: t.space[1] / 2 }]}>
          <AppText
            variant="subhead"
            accessibilityRole="header"
            style={{ fontFamily: t.type.headline.fontFamily }}
          >
            {MAP_COPY.nearbyTitle}
          </AppText>
          <AppText variant="caption" tone="secondary">
            {loading && !count ? MAP_COPY.nearbyLoading : MAP_COPY.nearbyCount(count)}
          </AppText>
        </View>
        <AppPressable
          onPress={onViewAll}
          feedback="opacity"
          accessibilityRole="link"
          accessibilityLabel={MAP_COPY.viewAll}
          hitSlop={{ top: t.space[2], bottom: t.space[2], left: t.space[2], right: t.space[2] }}
        >
          <AppText
            variant="caption"
            style={{ color: t.colors.accentText, fontFamily: t.type.headline.fontFamily }}
          >
            {MAP_COPY.viewAllShort}
          </AppText>
        </AppPressable>
      </View>

      <BottomSheetFlatList
        data={stations}
        keyExtractor={(station: NearbyStation) => station.id}
        renderItem={({ item }: { item: NearbyStation }) => (
          <StationListCard
            station={item}
            favourite={isFavourite(item.id)}
            onPress={onPressStation}
            onToggleFavourite={onToggleFavourite}
            onDirections={onDirections}
          />
        )}
        ListEmptyComponent={empty()}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          gap: t.space[3],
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
  grow: {
    flex: 1,
  },
});
