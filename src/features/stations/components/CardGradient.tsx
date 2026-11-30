import { StyleSheet } from 'react-native';

import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

type CardGradientProps = {
  color: string;
  id: string;
  // Scales every stop; below 1 for a softer tint.
  strength?: number;
  // 'down' fills from the top; 'corner' glows from the top-right into white.
  direction?: 'down' | 'corner';
};

// Most of the card in `color`, blending into white at the bottom edge. Extra stops ease the fade
// so there is no visible band.
const CardGradient = ({ color, id, strength = 1, direction = 'down' }: CardGradientProps) => (
  <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
    <Defs>
      <LinearGradient
        id={id}
        x1={direction === 'corner' ? '1' : '0'}
        y1="0"
        x2={direction === 'corner' ? '0.15' : '0'}
        y2="1"
      >
        <Stop offset="0" stopColor={color} stopOpacity={0.38 * strength} />
        <Stop offset="0.35" stopColor={color} stopOpacity={0.32 * strength} />
        <Stop offset="0.6" stopColor={color} stopOpacity={0.22 * strength} />
        <Stop offset="0.75" stopColor={color} stopOpacity={0.12 * strength} />
        <Stop offset="0.88" stopColor={color} stopOpacity={0.05 * strength} />
        <Stop offset="1" stopColor={color} stopOpacity={0} />
      </LinearGradient>
    </Defs>
    <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
  </Svg>
);

export default CardGradient;
