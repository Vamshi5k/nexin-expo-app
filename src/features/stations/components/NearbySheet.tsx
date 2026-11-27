import { useEffect, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import BottomSheet, {
  BottomSheetFlatList,
  type BottomSheetBackgroundProps,
} from '@gorhom/bottom-sheet';
import { ArrowUpRight, MapPinOff, SlidersHorizontal } from 'lucide-react-native';
import { ScrollView } from 'react-native-gesture-handler';

import {
  AppChip,
  AppEmptyState,
  AppGlass,
  AppPressable,
  AppSkeleton,
  AppText,
} from '@/shared/components';

import StationListCard from './StationListCard';

import { useTheme, withAlpha, type Theme } from '@/shared/theme';

import { MAP_COPY } from '../constants/stations.constants';
import { useNearbyFilter } from '../hooks/useNearbyFilter';
import type { NearbyStation } from '../types/stations.types';
import type { NearbyFilter } from '../utils/nearby';

type NearbySheetProps = {
  stations: NearbyStation[];
  loading: boolean;
  hasFilters: boolean;
  // Snaps back to the header, e.g. when a pin is picked on the map.
  collapsed: boolean;
  topInset: number;
  bottomInset: number;
  onExpand: () => void;
  isFavourite: (stationId: string) => boolean;
  onPressStation: (stationId: string) => void;
  onToggleFavourite: (stationId: string) => void;
  onDirections: (station: NearbyStation) => void;
  onViewAll: () => void;
  onClearFilters: () => void;
};

const SKELETONS = 4;
const BUTTON = 40;

export const nearbySheetPeek = (t: Theme) => t.space[12] * 2 + t.space[8];

const CHIPS: { key: keyof NearbyFilter; label: string }[] = [
  { key: 'available', label: MAP_COPY.chipAvailable },
  { key: 'ac', label: MAP_COPY.chipAc },
  { key: 'dc', label: MAP_COPY.chipDc },
];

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
  isFavourite,
  onPressStation,
  onToggleFavourite,
  onDirections,
  onViewAll,
  onClearFilters,
}: NearbySheetProps) => {
  const t = useTheme();
  const ref = useRef<BottomSheet>(null);
  const chips = useNearbyFilter(stations);
  const waiting = loading && !stations.length;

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
    if (chips.active) {
      return (
        <AppEmptyState
          icon={SlidersHorizontal}
          title={MAP_COPY.noMatch}
          actionLabel={MAP_COPY.clearChips}
          onAction={chips.clear}
        />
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
      <View style={{ gap: t.space[3], paddingBottom: t.space[3] }}>
        <View style={[styles.row, { gap: t.space[3], paddingHorizontal: t.layout.screenPadding }]}>
          <AppText
            variant="headline"
            accessibilityRole="header"
            numberOfLines={1}
            style={styles.grow}
          >
            {waiting ? MAP_COPY.nearbyLoading : MAP_COPY.nearbyHeading(stations.length)}
          </AppText>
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
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: t.space[2], paddingHorizontal: t.layout.screenPadding }}
        >
          {CHIPS.map(chip => (
            <AppChip
              key={chip.key}
              label={chip.label}
              selected={chips.filter[chip.key]}
              onPress={() => chips.toggle(chip.key)}
            />
          ))}
        </ScrollView>
      </View>

      <BottomSheetFlatList
        data={chips.shown}
        keyExtractor={(station: NearbyStation) => station.id}
        renderItem={({ item }: { item: NearbyStation }) => (
          <StationListCard
            station={item}
            compact
            favourite={isFavourite(item.id)}
            onPress={onPressStation}
            onToggleFavourite={onToggleFavourite}
            onDirections={onDirections}
          />
        )}
        ListEmptyComponent={empty()}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          gap: t.space[2] + t.space[1] / 2,
          paddingTop: t.space[1],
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
