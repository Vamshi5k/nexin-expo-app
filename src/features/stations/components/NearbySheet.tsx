import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import BottomSheet, {
  BottomSheetFlatList,
  useBottomSheetSpringConfigs,
  type BottomSheetBackgroundProps,
} from '@gorhom/bottom-sheet';
import { ArrowUpRight, MapPinOff, SlidersHorizontal } from 'lucide-react-native';
import { ScrollView } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  FadeIn,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { AppChip, AppEmptyState, AppPressable, AppSkeleton, AppText } from '@/shared/components';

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
  onPressStation: (stationId: string) => void;
  onDirections: (station: NearbyStation) => void;
  onViewAll: () => void;
  onClearFilters: () => void;
  // 0 at the peek, 1 when opened: the map fades its floating controls with it.
  animatedIndex?: SharedValue<number>;
};

const SKELETONS = 3;
const LINE = 2;
const LINE_MS = 1100;
const BUTTON = 40;

export const nearbySheetPeek = (t: Theme) => t.space[12] * 2 + t.space[8];

const CHIPS: { key: keyof NearbyFilter; label: string }[] = [
  { key: 'available', label: MAP_COPY.chipAvailable },
  { key: 'ac', label: MAP_COPY.chipAc },
  { key: 'dc', label: MAP_COPY.chipDc },
];

// Solid on both platforms: a blur over the live map redraws on every frame while panning.
const SheetBackground = ({ style }: BottomSheetBackgroundProps) => {
  const t = useTheme();
  return (
    <View
      style={[
        style,
        {
          borderRadius: t.radius.sheet,
          borderWidth: t.layout.hairline,
          borderColor: t.colors.border,
          backgroundColor: t.colors.bg,
        },
      ]}
    />
  );
};

// A thin line that sweeps under the header while the list refreshes, so nothing moves.
const RefreshLine = ({ active }: { active: boolean }) => {
  const t = useTheme();
  const reduceMotion = useReducedMotion();
  const sweep = useSharedValue(0);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (!active || reduceMotion) {
      cancelAnimation(sweep);
      sweep.set(0);
      return;
    }
    sweep.set(
      withRepeat(withTiming(1, { duration: LINE_MS, easing: Easing.inOut(Easing.quad) }), -1),
    );
    return () => cancelAnimation(sweep);
  }, [active, reduceMotion, sweep]);

  // A third of the track, sweeping from off the left edge to off the right one.
  const bar = useAnimatedStyle(() => ({
    transform: [{ translateX: -width * 0.3 + sweep.get() * width * 1.3 }],
  }));

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
      style={[
        styles.line,
        { height: LINE, marginHorizontal: t.layout.screenPadding, opacity: active ? 1 : 0 },
      ]}
    >
      <Animated.View
        style={[
          styles.sweep,
          bar,
          {
            width: width * 0.3,
            height: LINE,
            borderRadius: t.radius.pill,
            backgroundColor: t.colors.accent,
          },
        ]}
      />
    </View>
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
  animatedIndex,
}: NearbySheetProps) => {
  const t = useTheme();
  const ref = useRef<BottomSheet>(null);
  const chips = useNearbyFilter(stations);
  const waiting = loading && !stations.length;
  // Critically damped: settles cleanly with no overshoot.
  const animationConfigs = useBottomSheetSpringConfigs({
    damping: 80,
    stiffness: 500,
    overshootClamping: true,
  });

  useEffect(() => {
    if (collapsed) ref.current?.snapToIndex(0);
  }, [collapsed]);

  const empty = () => {
    if (loading) {
      return (
        <View style={{ gap: t.space[3] }}>
          {Array.from({ length: SKELETONS }, (_, index) => (
            <AppSkeleton key={index} height={t.space[12] * 2} radius={t.radius.card} />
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
      snapPoints={[nearbySheetPeek(t), '55%']}
      enableDynamicSizing={false}
      animationConfigs={animationConfigs}
      animatedIndex={animatedIndex}
      topInset={topInset}
      bottomInset={bottomInset}
      onChange={index => index > 0 && onExpand()}
      backgroundComponent={SheetBackground}
      handleIndicatorStyle={{
        width: t.space[8] + t.space[1],
        height: t.space[1] + 1,
        backgroundColor: t.colors.borderStrong,
      }}
      style={{ boxShadow: `0 -4px 16px ${withAlpha(t.colors.textPrimary, 0.08)}` }}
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
        <RefreshLine active={loading && stations.length > 0} />
      </View>

      <BottomSheetFlatList
        data={chips.shown}
        keyExtractor={(station: NearbyStation) => station.id}
        renderItem={({ item }: { item: NearbyStation }) => (
          <Animated.View entering={FadeIn.duration(200)}>
            <StationListCard
              station={item}
              compact
              onPress={onPressStation}
              onDirections={onDirections}
            />
          </Animated.View>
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
  line: { overflow: 'hidden' },
  sweep: { position: 'absolute', top: 0, left: 0 },
  button: {
    width: BUTTON,
    height: BUTTON,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
