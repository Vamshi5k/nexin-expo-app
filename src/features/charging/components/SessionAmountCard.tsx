import { StyleSheet, View } from 'react-native';

import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { AppText } from '@/shared/components';

import { useTheme } from '@/shared/theme';

import { SESSION_COPY } from '../constants/charging.constants';

type SessionAmountCardProps = {
  amount: string;
  detail: string | null;
  ended: boolean;
};

const GLOW = 0.16;

// The number a driver watches: what the session has cost so far, with the Station Details
// corner glow (accent while charging, success once it has ended).
const SessionAmountCard = ({ amount, detail, ended }: SessionAmountCardProps) => {
  const t = useTheme();
  const glow = ended ? t.colors.success : t.colors.accent;

  return (
    <View
      accessible
      accessibilityLabel={`${SESSION_COPY.amountSoFar}, ${amount}`}
      style={[
        styles.clip,
        {
          gap: t.space[1] / 2,
          paddingHorizontal: t.space[4],
          paddingVertical: t.space[3],
          borderRadius: t.radius.card,
          borderWidth: t.layout.hairline,
          borderColor: t.colors.border,
          backgroundColor: t.colors.surfaceRaised,
        },
      ]}
    >
      <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <RadialGradient id="session-amount-glow" cx="100%" cy="0%" rx="70%" ry="110%">
            <Stop offset="0" stopColor={glow} stopOpacity={GLOW} />
            <Stop offset="1" stopColor={glow} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#session-amount-glow)" />
      </Svg>
      <AppText variant="caption" tone="secondary" style={styles.overline}>
        {ended ? SESSION_COPY.amountTotal : SESSION_COPY.amountSoFar}
      </AppText>
      <AppText variant="title2" tabular>
        {amount}
      </AppText>
      {detail ? (
        <AppText variant="caption" tone="tertiary" tabular>
          {detail}
        </AppText>
      ) : null}
    </View>
  );
};

export default SessionAmountCard;

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  overline: { textTransform: 'uppercase', letterSpacing: 1 },
});
