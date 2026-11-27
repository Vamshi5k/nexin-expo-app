import { StyleSheet, View } from 'react-native';

import { AppCard, AppConnectorIcon, AppText } from '@/shared/components';

import { StatusLabel } from '@/features/stations';

import { useTheme, withAlpha } from '@/shared/theme';

import { formatRate } from '@/shared/utils/money';

import { CHARGING_COPY } from '../constants/charging.constants';
import type { ChargerSummary } from '../types/charging.types';

type ChargerCardProps = {
  charger: ChargerSummary;
  startable: boolean;
};

const SOFT = 0.14;

// The picked plug on a soft status circle, the station and connector, the specs as small
// sunken pills, then the live connector status with what to do next.
const ChargerCard = ({ charger, startable }: ChargerCardProps) => {
  const t = useTheme();
  const main = t.colors.status.connector[charger.connectorState].main;
  const type = charger.portType ?? '';
  const specs = [
    charger.powerType,
    charger.capacityKw !== null ? `${charger.capacityKw} kW` : null,
    charger.portType,
    charger.ratePaise ? `${formatRate(charger.ratePaise)}/${CHARGING_COPY.kwh}` : null,
  ].filter((spec): spec is string => !!spec);

  return (
    <AppCard elevation="elevated" style={{ gap: t.space[3], padding: t.space[4] }}>
      <View style={[styles.row, { gap: t.space[3] }]}>
        <View
          style={[
            styles.center,
            {
              width: t.space[12],
              height: t.space[12],
              borderRadius: t.radius.pill,
              backgroundColor: withAlpha(main, SOFT),
            },
          ]}
        >
          <AppConnectorIcon type={type} size={t.space[8] - t.space[1]} available={startable} />
        </View>
        <View style={[styles.grow, { gap: t.space[1] / 2 }]}>
          <AppText
            variant="subhead"
            numberOfLines={2}
            style={{ fontFamily: t.type.headline.fontFamily }}
          >
            {charger.stationName || charger.chargerId}
          </AppText>
          <AppText variant="caption" tone="secondary" numberOfLines={1}>
            {[
              charger.stationName ? charger.chargerId : null,
              CHARGING_COPY.connector(charger.connectorId),
            ]
              .filter(Boolean)
              .join(' · ')}
          </AppText>
        </View>
      </View>

      {specs.length ? (
        <View style={[styles.wrap, { gap: t.space[1] + t.space[1] / 2 }]}>
          {specs.map(spec => (
            <View
              key={spec}
              style={{
                paddingHorizontal: t.space[2] + t.space[1] / 2,
                paddingVertical: t.space[1] / 2,
                borderRadius: t.radius.pill,
                backgroundColor: t.colors.surfaceSunken,
              }}
            >
              <AppText variant="caption" tabular style={{ color: t.colors.textPrimary }}>
                {spec}
              </AppText>
            </View>
          ))}
        </View>
      ) : null}

      <View
        style={[
          styles.row,
          {
            gap: t.space[2],
            paddingTop: t.space[3],
            borderTopWidth: t.layout.hairline,
            borderTopColor: t.colors.border,
          },
        ]}
      >
        <StatusLabel label={charger.connectorLabel} state={charger.connectorState} />
        <AppText variant="caption" tone="tertiary" numberOfLines={1} style={styles.end}>
          {startable ? CHARGING_COPY.ready : CHARGING_COPY.busy}
        </AppText>
      </View>
    </AppCard>
  );
};

export default ChargerCard;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: {
    flex: 1,
  },
  end: {
    flex: 1,
    textAlign: 'right',
  },
});
