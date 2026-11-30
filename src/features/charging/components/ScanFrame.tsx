import type { ReactNode } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

import { useTheme } from '@/shared/theme';

import { SCAN_FRAME_RATIO } from '../constants/charging.constants';

type ScanFrameProps = {
  below?: ReactNode;
};

const CORNER = 28;
const STROKE = 4;

const CORNERS = [
  { top: 0, left: 0, borderTopWidth: STROKE, borderLeftWidth: STROKE },
  { top: 0, right: 0, borderTopWidth: STROKE, borderRightWidth: STROKE },
  { bottom: 0, left: 0, borderBottomWidth: STROKE, borderLeftWidth: STROKE },
  { bottom: 0, right: 0, borderBottomWidth: STROKE, borderRightWidth: STROKE },
] as const;

const ScanFrame = ({ below }: ScanFrameProps) => {
  const t = useTheme();
  const { width } = useWindowDimensions();
  const size = Math.round(width * SCAN_FRAME_RATIO);
  const shade = { backgroundColor: t.colors.overlay };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <View style={[styles.grow, shade]} />
      <View style={[styles.row, { height: size }]}>
        <View style={[styles.grow, shade]} />
        <View testID="scan-window" style={{ width: size, height: size }}>
          {CORNERS.map((corner, i) => (
            <View
              key={i}
              style={[
                styles.corner,
                corner,
                { borderColor: t.colors.accent, borderRadius: t.radius.control / 2 },
              ]}
            />
          ))}
        </View>
        <View style={[styles.grow, shade]} />
      </View>
      <View
        style={[styles.grow, shade, { paddingTop: t.space[5], paddingHorizontal: t.space[6] }]}
        pointerEvents="box-none"
      >
        {below}
      </View>
    </View>
  );
};

export default ScanFrame;

const styles = StyleSheet.create({
  grow: { flex: 1 },
  row: { flexDirection: 'row' },
  corner: { position: 'absolute', width: CORNER, height: CORNER },
});
