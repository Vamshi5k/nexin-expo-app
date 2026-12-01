import { useContext, useEffect, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { router } from 'expo-router';
import { BottomTabBarHeightCallbackContext, type BottomTabBarProps } from 'expo-router/tabs';
import { EvCharger, Map, ScanLine, User, Wallet, type LucideIcon } from 'lucide-react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppGlass, AppPressable, AppText } from '@/shared/components';

import { ResumeChargingBar } from '@/features/charging';

import { useTheme } from '@/shared/theme';

import { SCAN_HREF, SCAN_ROUTE, TAB_LABELS } from '../constants/home.constants';

const ICONS: Record<string, LucideIcon> = {
  home: Map,
  stations: EvCharger,
  wallet: Wallet,
  profile: User,
};

const FloatingTabBar = ({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const reportHeight = useContext(BottomTabBarHeightCallbackContext);
  // Tab: nav icon + caption label + breathing room; the scan circle uses the large button height.
  const barHeight = t.space[12] + t.space[5];
  const reduceMotion = useReducedMotion();
  // Every slot is the same width, so the highlight sits at index x slot; it slides there on the
  // UI thread, smooth even while the new tab is still mounting.
  const [slot, setSlot] = useState(0);
  const x = useSharedValue(0);
  const placed = useSharedValue(false);

  useEffect(() => {
    if (!slot) return;

    const target = state.index * slot;
    if (!placed.value || reduceMotion) {
      x.set(target);
      placed.set(true);
      return;
    }
    x.set(withSpring(target, t.motion.tabSpring));
  }, [slot, state.index, reduceMotion, x, placed, t.motion.tabSpring]);

  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  const onBarLayout = (event: LayoutChangeEvent) => {
    const inner = event.nativeEvent.layout.width - t.space[1] * 2;
    setSlot(inner / state.routes.length);
  };

  return (
    <View
      pointerEvents="box-none"
      onLayout={event => reportHeight?.(event.nativeEvent.layout.height)}
      style={[
        styles.wrap,
        { paddingHorizontal: t.space[4], paddingBottom: Math.max(insets.bottom, t.space[3]) },
      ]}
    >
      <ResumeChargingBar placement="tabs" style={{ marginBottom: t.space[2] }} />
      <AppGlass
        radius={t.radius.pill}
        style={[styles.bar, { height: barHeight, padding: t.space[1] }]}
      >
        <View onLayout={onBarLayout} style={StyleSheet.absoluteFill} pointerEvents="none">
          {slot ? (
            <Animated.View
              testID="tab-highlight"
              style={[
                styles.pill,
                {
                  top: t.space[1],
                  bottom: t.space[1],
                  left: t.space[1],
                  width: slot,
                  borderRadius: t.radius.pill,
                  backgroundColor: t.colors.accentSoft,
                },
                pill,
              ]}
            />
          ) : null}
        </View>
        {state.routes.map((route, index) => {
          if (route.name === SCAN_ROUTE) {
            return (
              <View key={route.key} style={styles.item}>
                <AppPressable
                  onPress={() => router.push(SCAN_HREF)}
                  haptic="light"
                  accessibilityRole="button"
                  accessibilityLabel={TAB_LABELS.scan}
                  style={[
                    styles.scan,
                    {
                      width: t.layout.buttonHeight,
                      height: t.layout.buttonHeight,
                      borderRadius: t.radius.pill,
                      backgroundColor: t.colors.accent,
                    },
                  ]}
                >
                  <ScanLine
                    color={t.colors.onAccent}
                    size={t.icon.nav}
                    strokeWidth={t.icon.stroke}
                  />
                </AppPressable>
              </View>
            );
          }

          const focused = state.index === index;
          const label = descriptors[route.key]?.options.title ?? route.name;
          const Icon = ICONS[route.name] ?? Map;
          const color = focused ? t.colors.accentText : t.colors.textSecondary;

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) navigateToTab(route.key);
          };

          return (
            <AppPressable
              key={route.key}
              onPress={onPress}
              haptic={focused ? false : 'light'}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              style={[styles.item, { borderRadius: t.radius.pill }]}
            >
              <Icon color={color} size={t.icon.nav} strokeWidth={t.icon.stroke} />
              <AppText
                variant="caption"
                numberOfLines={1}
                style={{ color }}
                maxFontSizeMultiplier={1.1}
              >
                {label}
              </AppText>
            </AppPressable>
          );
        })}
      </AppGlass>
    </View>
  );
};

export default FloatingTabBar;

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  item: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    position: 'absolute',
  },
  scan: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
