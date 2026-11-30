import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components';

import LiveValue from './LiveValue';

import { useTheme } from '@/shared/theme';

export type SessionStat = { label: string; value: string; unit?: string; note?: string };

type SessionStatsCardProps = {
  stats: SessionStat[];
};

// One card, equal columns split by hairlines: the live numbers a driver checks at a glance.
const SessionStatsCard = ({ stats }: SessionStatsCardProps) => {
  const t = useTheme();

  return (
    <View
      style={[
        styles.row,
        {
          paddingVertical: t.space[3],
          borderRadius: t.radius.card,
          borderWidth: t.layout.hairline,
          borderColor: t.colors.border,
          backgroundColor: t.colors.surfaceRaised,
        },
      ]}
    >
      {stats.map((stat, index) => (
        <Fragment key={stat.label}>
          {index ? (
            <View
              style={[
                styles.divider,
                { width: t.layout.hairline, backgroundColor: t.colors.border },
              ]}
            />
          ) : null}
          <View
            accessible
            accessibilityLabel={`${stat.label}, ${stat.value}${stat.unit ? `${stat.unit.startsWith('/') ? '' : ' '}${stat.unit}` : ''}`}
            style={[styles.cell, { gap: t.space[1] / 2, paddingHorizontal: t.space[2] }]}
          >
            <AppText variant="caption" tone="secondary" numberOfLines={1}>
              {stat.label}
            </AppText>
            <View style={[styles.baseline, { gap: t.space[1] / 2 }]}>
              <LiveValue
                variant="headline"
                numberOfLines={1}
                adjustsFontSizeToFit
                style={styles.shrink}
              >
                {stat.value}
              </LiveValue>
              {stat.unit ? (
                <AppText variant="caption" tone="secondary">
                  {stat.unit}
                </AppText>
              ) : null}
            </View>
            {stat.note ? (
              <AppText variant="caption" tone="tertiary" numberOfLines={1}>
                {stat.note}
              </AppText>
            ) : null}
          </View>
        </Fragment>
      ))}
    </View>
  );
};

export default SessionStatsCard;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'stretch' },
  cell: { flex: 1, alignItems: 'center' },
  divider: { alignSelf: 'stretch' },
  baseline: { flexDirection: 'row', alignItems: 'baseline' },
  shrink: { flexShrink: 1 },
});
