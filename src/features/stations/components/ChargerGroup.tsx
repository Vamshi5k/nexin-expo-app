import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Check, Copy, EvCharger, Gauge, Tag, Zap } from 'lucide-react-native';
import Animated from 'react-native-reanimated';

import { AppConnectorIcon, AppPressable, AppText } from '@/shared/components';

import StatusLabel from './StatusLabel';

import { useTheme, withAlpha } from '@/shared/theme';

import { formatRate } from '@/shared/utils/money';
import { riseIn } from '@/shared/utils/motion';

import {
  CARD_COPY,
  chargerIdLabel,
  chargerName,
  connectorTitle,
  DETAILS_COPY,
  freeBadge,
} from '../constants/stations.constants';
import type { Charger, Connector } from '../types/stations.types';
import { canStartCharging, chargingProgress, freeConnectors } from '../utils/connector';

type ChargerGroupProps = {
  charger: Charger;
  index: number;
  onConnectorPress: (charger: Charger, connector: Connector) => void;
  onCopyId: (charger: Charger) => void;
};

type ChargerIdChipProps = {
  id: string;
  onCopy: () => void;
};

type SpecStripProps = {
  charger: Charger;
};

type ConnectorRowProps = {
  charger: Charger;
  connector: Connector;
  onPress: (charger: Charger, connector: Connector) => void;
};

const SOFT = 0.12;

// One list row per connector: the plug on a soft status circle, the type over a light line
// ("Connector 1", or the battery % while charging), and the glowing status on the right.
const ConnectorRow = ({ charger, connector, onPress }: ConnectorRowProps) => {
  const t = useTheme();
  const startable = canStartCharging(connector.state);
  const charging = connector.state === 'charging';
  const type = connector.portType ?? DETAILS_COPY.unknownType;
  const main = t.colors.status.connector[connector.state].main;
  const progress = chargingProgress(connector);
  const plug = t.space[10];

  return (
    <AppPressable
      onPress={() => onPress(charger, connector)}
      feedback="opacity"
      accessibilityRole="button"
      accessibilityLabel={`${connectorTitle(connector.connectorId)}, ${type}, ${connector.label}`}
      accessibilityState={{ disabled: !startable }}
      style={[styles.row, { gap: t.space[3], paddingVertical: t.space[2] + t.space[1] / 2 }]}
    >
      <View
        style={[
          styles.center,
          {
            width: plug,
            height: plug,
            borderRadius: t.radius.pill,
            backgroundColor: withAlpha(main, SOFT),
          },
        ]}
      >
        <AppConnectorIcon type={type} size={t.space[6]} available={startable || charging} />
      </View>

      <View style={[styles.grow, { gap: t.space[1] / 2 }]}>
        <AppText
          variant="subhead"
          numberOfLines={1}
          style={[
            { fontFamily: t.type.headline.fontFamily },
            startable || charging ? undefined : { color: t.colors.textSecondary },
          ]}
        >
          {type}
        </AppText>
        <AppText variant="caption" tone="tertiary" tabular numberOfLines={1}>
          {charging
            ? (progress ?? connectorTitle(connector.connectorId))
            : connectorTitle(connector.connectorId)}
        </AppText>
      </View>

      <StatusLabel label={connector.label} state={connector.state} />
    </AppPressable>
  );
};

const COPIED_MS = 1500;

// The id printed on the unit, so a driver can match the card and quote it to support.
const ChargerIdChip = ({ id, onCopy }: ChargerIdChipProps) => {
  const t = useTheme();
  const [copied, setCopied] = useState(false);
  const Icon = copied ? Check : Copy;

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <AppPressable
      onPress={() => {
        onCopy();
        setCopied(true);
      }}
      feedback="opacity"
      haptic="selection"
      accessibilityRole="button"
      accessibilityLabel={chargerIdLabel(id)}
      accessibilityHint={DETAILS_COPY.copyChargerIdHint}
      hitSlop={t.space[2]}
      style={[
        styles.row,
        styles.chip,
        {
          gap: t.space[1] + t.space[1] / 2,
          paddingLeft: t.space[2],
          paddingRight: t.space[2] - t.space[1] / 2,
          paddingVertical: t.space[1] / 2,
          borderRadius: t.radius.pill,
          borderWidth: t.layout.hairline,
          borderColor: t.colors.border,
          backgroundColor: t.colors.surfaceSunken,
        },
      ]}
    >
      <AppText
        variant="caption"
        tabular
        numberOfLines={1}
        style={[styles.shrink, { color: t.colors.textSecondary }]}
      >
        {id}
      </AppText>
      <Icon
        color={copied ? t.colors.successText : t.colors.textTertiary}
        size={t.space[3] + t.space[1] / 2}
        strokeWidth={2}
      />
    </AppPressable>
  );
};

// Type, power and rate as three quiet cells, like the Charging Summary card.
const SpecStrip = ({ charger }: SpecStripProps) => {
  const t = useTheme();
  const iconProps = { color: t.colors.accentText, size: t.space[3], strokeWidth: 2 };
  const cells = [
    { label: DETAILS_COPY.specType, value: charger.powerType, icon: <Zap {...iconProps} /> },
    {
      label: DETAILS_COPY.specPower,
      value: charger.capacityKw !== null ? `${charger.capacityKw} kW` : null,
      icon: <Gauge {...iconProps} />,
    },
    {
      label: DETAILS_COPY.specRate,
      value:
        charger.pricePerKwhPaise !== null
          ? `${formatRate(charger.pricePerKwhPaise)}${CARD_COPY.price}`
          : null,
      icon: <Tag {...iconProps} />,
    },
  ].filter(cell => cell.value !== null);

  if (!cells.length) return null;

  return (
    <View style={[styles.row, { gap: t.space[2] }]}>
      {cells.map(cell => (
        <View
          key={cell.label}
          accessible
          accessibilityLabel={`${cell.label}, ${cell.value}`}
          style={[
            styles.grow,
            {
              gap: t.space[1],
              paddingHorizontal: t.space[2] + t.space[1] / 2,
              paddingVertical: t.space[2],
              borderRadius: t.radius.control,
              backgroundColor: t.colors.surfaceSunken,
            },
          ]}
        >
          <View style={[styles.row, { gap: t.space[1] }]}>
            {cell.icon}
            <AppText variant="caption" tone="tertiary" numberOfLines={1}>
              {cell.label}
            </AppText>
          </View>
          <AppText
            variant="subhead"
            tabular
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{ fontFamily: t.type.headline.fontFamily }}
          >
            {cell.value}
          </AppText>
        </View>
      ))}
    </View>
  );
};

// One charger as a single card: name and specs with the free count, a hairline, then its
// connectors as list rows.
const ChargerGroup = ({ charger, index, onConnectorPress, onCopyId }: ChargerGroupProps) => {
  const t = useTheme();
  const free = freeConnectors(charger);
  const total = charger.connectors.length;
  const tile = t.space[10];

  return (
    <Animated.View
      entering={riseIn(index + 1)}
      style={{
        paddingHorizontal: t.space[4],
        borderRadius: t.radius.card,
        borderWidth: t.layout.hairline,
        borderColor: t.colors.border,
        backgroundColor: t.colors.surfaceRaised,
      }}
    >
      <View
        style={{
          gap: t.space[3],
          paddingVertical: t.space[4],
          borderBottomWidth: t.layout.hairline,
          borderBottomColor: t.colors.border,
        }}
      >
        <View style={[styles.row, { gap: t.space[3] }]}>
          <View
            style={[
              styles.center,
              {
                width: tile,
                height: tile,
                borderRadius: t.radius.control,
                backgroundColor: t.colors.accentSoft,
              },
            ]}
          >
            <EvCharger
              color={t.colors.accentText}
              size={t.icon.control}
              strokeWidth={t.icon.stroke}
            />
          </View>
          <View style={[styles.grow, { gap: t.space[1] }]}>
            <AppText
              variant="subhead"
              numberOfLines={1}
              accessibilityRole="header"
              style={{ fontFamily: t.type.headline.fontFamily }}
            >
              {chargerName(index)}
            </AppText>
            <ChargerIdChip id={charger.chargerId} onCopy={() => onCopyId(charger)} />
          </View>
          {total ? (
            <View
              style={[
                styles.row,
                {
                  gap: t.space[1] + t.space[1] / 2,
                  paddingHorizontal: t.space[2] + t.space[1] / 2,
                  paddingVertical: t.space[1],
                  borderRadius: t.radius.pill,
                  backgroundColor: free ? t.colors.successSoft : t.colors.surfaceSunken,
                },
              ]}
            >
              <View
                style={{
                  width: t.space[1] + t.space[1] / 2,
                  height: t.space[1] + t.space[1] / 2,
                  borderRadius: t.radius.pill,
                  backgroundColor: free ? t.colors.success : t.colors.textTertiary,
                }}
              />
              <AppText
                variant="caption"
                tabular
                style={{
                  fontFamily: t.type.headline.fontFamily,
                  color: free ? t.colors.successText : t.colors.textTertiary,
                }}
              >
                {freeBadge(free, total)}
              </AppText>
            </View>
          ) : null}
        </View>
        <SpecStrip charger={charger} />
      </View>

      <View style={{ paddingVertical: t.space[1] }}>
        {charger.connectors.map((connector, position) => (
          <View key={connector.id}>
            {position ? (
              <View
                style={{
                  height: t.layout.hairline,
                  marginLeft: t.space[10] + t.space[3],
                  backgroundColor: t.colors.border,
                }}
              />
            ) : null}
            <ConnectorRow charger={charger} connector={connector} onPress={onConnectorPress} />
          </View>
        ))}
      </View>
    </Animated.View>
  );
};

export default ChargerGroup;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: {
    flex: 1,
  },
  shrink: {
    flexShrink: 1,
  },
  chip: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
});
