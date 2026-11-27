import { useState } from 'react';
import { StyleSheet, View, type AccessibilityActionEvent } from 'react-native';

import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import { useTheme, withAlpha } from '@/shared/theme';

import { haptics } from '@/shared/utils/haptics';

export type RangeValue = { start: number; end: number };

export type AppRangeSliderProps = {
  value: RangeValue;
  onChange: (value: RangeValue) => void;
  min?: number;
  max: number;
  step: number;
  accessibilityLabel: string;
  startLabel: string;
  endLabel: string;
  // How a value reads aloud, e.g. "25%".
  format?: (n: number) => string;
};

const THUMB = 26;
const TRACK = 6;

type Handle = 'start' | 'end';

// Two thumbs on one track, snapping to `step`. Dragging anywhere moves the nearer thumb; they
// never cross and stay a step apart. Each thumb is adjustable for screen readers.
const AppRangeSlider = ({
  value,
  onChange,
  min = 0,
  max,
  step,
  accessibilityLabel,
  startLabel,
  endLabel,
  format = String,
}: AppRangeSliderProps) => {
  const t = useTheme();
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<Handle | null>(null);
  const usable = Math.max(1, width - THUMB);
  const span = max - min;

  const toX = (n: number) => ((n - min) / span) * usable;
  const toValue = (x: number) => {
    const raw = min + ((x - THUMB / 2) / usable) * span;
    return Math.min(max, Math.max(min, Math.round(raw / step) * step));
  };

  const move = (handle: Handle, next: number) => {
    const range =
      handle === 'start'
        ? { start: Math.min(next, value.end - step), end: value.end }
        : { start: value.start, end: Math.max(next, value.start + step) };
    if (range.start === value.start && range.end === value.end) return;
    if (range.start < min || range.end > max) return;
    haptics.selection();
    onChange(range);
  };

  const nearer = (x: number): Handle => {
    const n = toValue(x);
    if (n <= value.start) return 'start';
    if (n >= value.end) return 'end';
    return n - value.start < value.end - n ? 'start' : 'end';
  };

  const pan = usePanGesture({
    runOnJS: true,
    activeOffsetX: [-4, 4],
    failOffsetY: [-12, 12],
    onBegin: e => setActive(nearer(e.x)),
    onUpdate: e => {
      const handle = active ?? nearer(e.x);
      move(handle, toValue(e.x));
    },
    onFinalize: () => setActive(null),
  });

  const thumb = (handle: Handle) => {
    const n = value[handle];
    const label = handle === 'start' ? startLabel : endLabel;
    const onAction = (e: AccessibilityActionEvent) =>
      move(handle, n + (e.nativeEvent.actionName === 'increment' ? step : -step));

    return (
      <View
        key={handle}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ min, max, now: n, text: format(n) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={onAction}
        style={[
          styles.thumb,
          {
            left: toX(n),
            borderRadius: t.radius.pill,
            borderColor: t.colors.accent,
            backgroundColor: t.colors.surface,
            boxShadow: `0 2px 8px ${withAlpha(t.colors.textPrimary, active === handle ? 0.28 : 0.16)}`,
            transform: [{ scale: active === handle ? 1.12 : 1 }],
          },
        ]}
      />
    );
  };

  return (
    <GestureDetector gesture={pan}>
      <View
        accessibilityLabel={accessibilityLabel}
        onLayout={e => setWidth(e.nativeEvent.layout.width)}
        style={styles.area}
      >
        <View
          style={[
            styles.track,
            { borderRadius: t.radius.pill, backgroundColor: t.colors.surfaceSunken },
          ]}
        />
        {width ? (
          <View
            style={[
              styles.fill,
              {
                left: toX(value.start) + THUMB / 2,
                width: toX(value.end) - toX(value.start),
                borderRadius: t.radius.pill,
                backgroundColor: t.colors.accent,
              },
            ]}
          />
        ) : null}
        {width ? [thumb('start'), thumb('end')] : null}
      </View>
    </GestureDetector>
  );
};

export default AppRangeSlider;

const styles = StyleSheet.create({
  area: {
    height: THUMB + 16,
    justifyContent: 'center',
  },
  track: {
    position: 'absolute',
    left: THUMB / 2,
    right: THUMB / 2,
    height: TRACK,
  },
  fill: {
    position: 'absolute',
    height: TRACK,
  },
  thumb: {
    position: 'absolute',
    top: 8,
    width: THUMB,
    height: THUMB,
    borderWidth: 2,
  },
});
