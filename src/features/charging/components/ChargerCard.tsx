import { StyleSheet, View } from 'react-native';

import { PlugZap } from 'lucide-react-native';

import { AppText } from '@/shared/components';

import { useTheme, withAlpha } from '@/shared/theme';

import { formatRate } from '@/shared/utils/money';

import { CHARGING_COPY } from '../constants/charging.constants';
import type { ChargerSummary } from '../types/charging.types';

type ChargerCardProps = {
  charger: ChargerSummary;
  startable: boolean;
};

// The dark hero: the station with its live status pill, charger and connector, the specs in a
// four-cell strip, and what to do next. Ink and surface swap, so it follows dark mode too.
const ChargerCard = ({ charger, startable }: ChargerCardProps) => {
  const t = useTheme();
  const ink = t.colors.surface;
  const muted = withAlpha(ink, 0.62);
  const status = t.colors.status.connector[charger.connectorState].main;
  const cells = [
    { label: CHARGING_COPY.type, value: charger.powerType },
    {
      label: CHARGING_COPY.power,
      value: charger.capacityKw !== null ? `${charger.capacityKw} kW` : null,
    },
    { label: CHARGING_COPY.plug, value: charger.portType },
    {
      label: CHARGING_COPY.rate,
      value: charger.ratePaise ? formatRate(charger.ratePaise) : null,
    },
  ];

  return (
    <View
      style={{
        gap: t.space[4],
        padding: t.space[5],
        borderRadius: t.radius.sheet,
        backgroundColor: t.colors.textPrimary,
      }}
    >
      <View style={[styles.top, { gap: t.space[3] }]}>
        <View style={[styles.grow, { gap: t.space[1] }]}>
          <AppText variant="title3" numberOfLines={2} style={{ color: ink }}>
            {charger.stationName || charger.chargerId}
          </AppText>
          <AppText variant="caption" numberOfLines={1} style={{ color: muted }}>
            {[
              charger.stationName ? charger.chargerId : null,
              CHARGING_COPY.connector(charger.connectorId),
            ]
              .filter(Boolean)
              .join(' · ')}
          </AppText>
        </View>
        <View
          accessible
          accessibilityLabel={charger.connectorLabel}
          style={[
            styles.row,
            {
              gap: t.space[1] + t.space[1] / 2,
              paddingHorizontal: t.space[2] + t.space[1] / 2,
              paddingVertical: t.space[1],
              borderRadius: t.radius.pill,
              backgroundColor: withAlpha(status, 0.2),
            },
          ]}
        >
          <View
            style={{
              width: t.space[2],
              height: t.space[2],
              borderRadius: t.radius.pill,
              backgroundColor: status,
              boxShadow: `0 0 6px 1px ${withAlpha(status, 0.7)}`,
            }}
          />
          <AppText
            variant="caption"
            numberOfLines={1}
            style={{ color: status, fontFamily: t.type.headline.fontFamily }}
          >
            {charger.connectorLabel}
          </AppText>
        </View>
      </View>

      <View
        style={[
          styles.row,
          {
            borderRadius: t.radius.control,
            backgroundColor: withAlpha(ink, 0.07),
          },
        ]}
      >
        {cells.map((cell, index) => (
          <View
            key={cell.label}
            accessible
            accessibilityLabel={`${cell.label}, ${cell.value ?? '–'}`}
            style={[
              styles.grow,
              {
                gap: t.space[1] / 2,
                paddingHorizontal: t.space[3],
                paddingVertical: t.space[3],
                borderLeftWidth: index ? 1 : 0,
                borderLeftColor: withAlpha(ink, 0.08),
              },
            ]}
          >
            <AppText variant="caption" style={{ color: muted }}>
              {cell.label}
            </AppText>
            <AppText
              variant="subhead"
              tabular
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{ color: ink, fontFamily: t.type.headline.fontFamily }}
            >
              {cell.value ?? '–'}
            </AppText>
          </View>
        ))}
      </View>

      <View style={[styles.row, { gap: t.space[2] }]}>
        <PlugZap
          color={startable ? t.colors.accent : t.colors.warning}
          size={t.icon.meta}
          strokeWidth={t.icon.stroke}
        />
        <AppText variant="caption" numberOfLines={1} style={[styles.grow, { color: muted }]}>
          {startable ? CHARGING_COPY.ready : CHARGING_COPY.busy}
        </AppText>
      </View>
    </View>
  );
};

export default ChargerCard;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  grow: {
    flex: 1,
  },
});
