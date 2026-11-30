import { useEffect, useId } from 'react';
import { View } from 'react-native';

import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useTheme, withAlpha } from '@/shared/theme';

type SessionCarVisualProps = {
  // 0..1: how full the battery pack is drawn.
  progress: number;
  // 'success' once the session has ended.
  tone?: 'accent' | 'success';
  // Charge flowing through the pack while the session is live.
  live: boolean;
  width: number;
};

const AnimatedRect = Animated.createAnimatedComponent(Rect);

// Drawn in a 320 x 130 viewBox: a clean side-view hatchback facing right, a battery pack between
// the wheels, and a charge port on the rear panel with its cable leaving the frame.
const VIEW = { w: 320, h: 130 };
const BODY =
  'M22 98 C22 86 28 80 40 78 L72 73 C88 54 108 42 136 40 L196 40 C222 40 242 52 262 72 ' +
  'L290 78 C301 81 304 88 304 98 L304 101 C304 105 301 107 297 107 L268 107 ' +
  'C268 92 256 82 242 82 C228 82 216 92 216 107 L104 107 C104 92 92 82 78 82 ' +
  'C64 82 52 92 52 107 L28 107 C24 107 22 104 22 100 Z';
const GLASS = 'M94 71 C106 56 120 48 138 47 L192 47 C212 47 228 56 244 71 Z';
const CABLE = 'M44 90 C32 94 20 100 14 112 C10 120 8 126 6 130';
const PORT = { x: 44, y: 89 };
const PACK = { x: 100, y: 88, w: 120, h: 10 };
const WHEELS = [78, 242];
const SHINE = 26;
const FLOW_MS = 1600;

const SessionCarVisual = ({ progress, tone = 'accent', live, width }: SessionCarVisualProps) => {
  const t = useTheme();
  const id = useId().replace(/:/g, '');
  const reduceMotion = useReducedMotion();
  const flow = useSharedValue(0);
  const height = (width * VIEW.h) / VIEW.w;
  const color = tone === 'success' ? t.colors.success : t.colors.accent;
  const deep = tone === 'success' ? t.colors.successText : t.colors.accentPressed;
  const fillW = Math.max(0, Math.min(1, progress)) * PACK.w;
  const flowing = live && !reduceMotion && fillW > SHINE;

  useEffect(() => {
    if (!flowing) {
      cancelAnimation(flow);
      flow.set(0);
      return;
    }
    flow.set(
      withRepeat(withTiming(1, { duration: FLOW_MS, easing: Easing.inOut(Easing.quad) }), -1),
    );
    return () => cancelAnimation(flow);
  }, [flowing, flow]);

  const shine = useAnimatedProps(() => ({ x: PACK.x - SHINE + (fillW + SHINE) * flow.get() }));

  return (
    <View
      style={{ width, height }}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
    >
      <Svg width={width} height={height} viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}>
        <Defs>
          <LinearGradient id={`fill-${id}`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={deep} />
            <Stop offset="1" stopColor={color} />
          </LinearGradient>
          <LinearGradient id={`shine-${id}`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={t.colors.onAccent} stopOpacity={0} />
            <Stop offset="0.5" stopColor={t.colors.onAccent} stopOpacity={0.55} />
            <Stop offset="1" stopColor={t.colors.onAccent} stopOpacity={0} />
          </LinearGradient>
          <ClipPath id={`charge-${id}`}>
            <Rect x={PACK.x} y={PACK.y} width={fillW} height={PACK.h} rx={PACK.h / 2} />
          </ClipPath>
        </Defs>

        {/* Ground shadow */}
        <Rect
          x={40}
          y={118}
          width={244}
          height={4}
          rx={2}
          fill={withAlpha(t.colors.textPrimary, 0.06)}
        />

        {/* Body, glass, lights */}
        <Path
          d={BODY}
          fill={t.colors.surfaceRaised}
          stroke={t.colors.borderStrong}
          strokeWidth={1.5}
        />
        <Path d={GLASS} fill={withAlpha(t.colors.textPrimary, 0.07)} />
        <Path d="M167 47 L167 71" stroke={t.colors.borderStrong} strokeWidth={1.5} />
        <Rect x={284} y={82} width={14} height={4} rx={2} fill={withAlpha(color, 0.8)} />
        <Rect x={23} y={80} width={6} height={5} rx={2} fill={withAlpha(t.colors.danger, 0.55)} />

        {/* Cable and charge port, on the rear panel */}
        <Path
          d={CABLE}
          stroke={t.colors.borderStrong}
          strokeWidth={4}
          strokeLinecap="round"
          fill="none"
        />
        <Circle cx={PORT.x} cy={PORT.y} r={6} fill={withAlpha(color, live ? 0.3 : 0.18)} />
        <Circle cx={PORT.x} cy={PORT.y} r={3} fill={color} />

        {/* Battery pack */}
        <Rect
          x={PACK.x}
          y={PACK.y}
          width={PACK.w}
          height={PACK.h}
          rx={PACK.h / 2}
          fill={withAlpha(t.colors.textPrimary, 0.08)}
        />
        {fillW > 0 ? (
          <G clipPath={`url(#charge-${id})`}>
            <Rect x={PACK.x} y={PACK.y} width={fillW} height={PACK.h} fill={`url(#fill-${id})`} />
            {flowing ? (
              <AnimatedRect
                y={PACK.y}
                width={SHINE}
                height={PACK.h}
                fill={`url(#shine-${id})`}
                animatedProps={shine}
              />
            ) : null}
          </G>
        ) : null}

        {/* Wheels */}
        {WHEELS.map(cx => (
          <G key={cx}>
            <Circle cx={cx} cy={107} r={20} fill={t.colors.textPrimary} />
            <Circle cx={cx} cy={107} r={9} fill={t.colors.surfaceRaised} />
            <Circle cx={cx} cy={107} r={3} fill={t.colors.borderStrong} />
          </G>
        ))}
      </Svg>
    </View>
  );
};

export default SessionCarVisual;
