import { StyleSheet, View } from 'react-native';

import { Gauge, PlugZap, Tag, Zap } from 'lucide-react-native';

import { AppConnectorIcon, AppText } from '@/shared/components';

import { isOutOfService, statusInk } from '@/features/stations';

import { useTheme, withAlpha } from '@/shared/theme';

import { formatRate } from '@/shared/utils/money';

import { CHARGING_COPY } from '../constants/charging.constants';
import type { ChargerSummary } from '../types/charging.types';

type ChargerCardProps = {
  charger: ChargerSummary;
  startable: boolean;
};

const ChargerCard = ({ charger, startable }: ChargerCardProps) => {
  const t = useTheme();
  const strong = t.colors.textPrimary;
  const muted = t.colors.textSecondary;
  const status = t.colors.status.connector[charger.connectorState].main;
  // Status colours are too light for text on white; same shade as the Station Details rows.
  const ink = t.colors[statusInk(charger.connectorState)];
  const down = isOutOfService(charger.connectorState);
  const iconProps = { color: t.colors.accentText, size: 12, strokeWidth: 2 };
  const cells = [
    { label: CHARGING_COPY.type, value: charger.powerType, icon: <Zap {...iconProps} /> },
    {
      label: CHARGING_COPY.power,
      value: charger.capacityKw !== null ? `${charger.capacityKw} kW` : null,
      icon: <Gauge {...iconProps} />,
    },
    {
      label: CHARGING_COPY.plug,
      value: charger.portType,
      icon: <AppConnectorIcon type={charger.portType ?? ''} size={14} available />,
    },
    {
      label: CHARGING_COPY.rate,
      value: charger.ratePaise ? formatRate(charger.ratePaise) : null,
      icon: <Tag {...iconProps} />,
    },
  ];

  return (
    <View
      style={{
        gap: t.space[3],
        padding: t.space[4],
        borderRadius: t.radius.card,
        borderWidth: t.layout.hairline,
        borderColor: t.colors.borderStrong,
        backgroundColor: t.colors.surfaceRaised,
      }}
    >
      <View style={[styles.top, { gap: t.space[3] }]}>
        <View style={[styles.grow, { gap: t.space[1] }]}>
          <AppText variant="headline" numberOfLines={2} style={{ color: strong }}>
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
              backgroundColor: withAlpha(status, 0.12),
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
            style={{ color: ink, fontFamily: t.type.headline.fontFamily }}
          >
            {charger.connectorLabel}
          </AppText>
        </View>
      </View>

      <View style={[styles.row, { gap: t.space[2] }]}>
        {cells.map(cell => (
          <View
            key={cell.label}
            accessible
            accessibilityLabel={`${cell.label}, ${cell.value ?? '–'}`}
            style={[
              styles.grow,
              {
                gap: t.space[2],
                paddingHorizontal: t.space[2],
                paddingVertical: t.space[2] + t.space[1] / 2,
                borderRadius: t.radius.control,
                backgroundColor: t.colors.surfaceSunken,
              },
            ]}
          >
            <View
              style={[
                styles.center,
                {
                  width: t.space[6],
                  height: t.space[6],
                  borderRadius: t.radius.pill,
                  backgroundColor: t.colors.surfaceRaised,
                },
              ]}
            >
              {cell.icon}
            </View>
            <View style={{ gap: t.space[1] / 2 }}>
              <AppText
                variant="caption"
                tabular
                numberOfLines={1}
                adjustsFontSizeToFit
                style={{ color: strong, fontFamily: t.type.headline.fontFamily }}
              >
                {cell.value ?? '–'}
              </AppText>
              <AppText variant="caption" numberOfLines={1} style={{ color: muted }}>
                {cell.label}
              </AppText>
            </View>
          </View>
        ))}
      </View>

      <View style={[styles.row, { gap: t.space[2] }]}>
        <PlugZap
          color={
            startable ? t.colors.accentText : down ? t.colors.dangerText : t.colors.warningText
          }
          size={t.icon.meta}
          strokeWidth={t.icon.stroke}
        />
        <AppText variant="caption" numberOfLines={1} style={[styles.grow, { color: muted }]}>
          {startable ? CHARGING_COPY.ready : down ? CHARGING_COPY.outOfService : CHARGING_COPY.busy}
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
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
