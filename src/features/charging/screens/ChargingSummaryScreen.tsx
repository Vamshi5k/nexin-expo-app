import { View } from 'react-native';

import { router } from 'expo-router';
import { MapPin, ScanLine, SearchX, Unplug } from 'lucide-react-native';
import Animated from 'react-native-reanimated';

import {
  AppButton,
  AppEmptyState,
  AppErrorState,
  AppScreen,
  AppSkeleton,
} from '@/shared/components';

import ChargeInputCard from '../components/ChargeInputCard';
import ChargerCard from '../components/ChargerCard';
import EstimateCard from '../components/EstimateCard';
import InsufficientBalanceSheet from '../components/InsufficientBalanceSheet';
import PreparingSheet from '../components/PreparingSheet';
import SetupHeader from '../components/SetupHeader';
import StartFooter from '../components/StartFooter';
import VehicleRow from '../components/VehicleRow';
import VehicleSheet from '../components/VehicleSheet';

import { useTheme } from '@/shared/theme';

import { formatPaise } from '@/shared/utils/money';
import { riseIn } from '@/shared/utils/motion';

import { CHARGING_COPY, CHARGING_HREF } from '../constants/charging.constants';
import { useChargingSummary } from '../hooks/useChargingSummary';

type ChargingSummaryScreenProps = {
  chargerId?: string;
  connectorId?: string;
  fromScan?: boolean;
};

const ChargingSummaryScreen = ({
  chargerId,
  connectorId,
  fromScan,
}: ChargingSummaryScreenProps) => {
  const t = useTheme();
  const summary = useChargingSummary({ chargerId, connectorId });
  const { charger, vehicle } = summary;
  // A scanned code can name a charger the server doesn't know (#30), so give the scanner back.
  const exit = fromScan
    ? {
        label: CHARGING_COPY.scanAgain,
        icon: ScanLine,
        go: () => router.replace(CHARGING_HREF.scan),
      }
    : { label: CHARGING_COPY.backToMap, icon: MapPin, go: () => router.replace(CHARGING_HREF.map) };

  const addVehicle = () => {
    vehicle.closeSheet();
    router.push(CHARGING_HREF.addVehicle);
  };

  const body = () => {
    if (summary.missing) {
      return (
        <AppEmptyState
          icon={Unplug}
          title={CHARGING_COPY.loadError}
          description={CHARGING_COPY.missing}
          actionLabel={exit.label}
          actionIcon={exit.icon}
          onAction={exit.go}
        />
      );
    }
    if (summary.failed && summary.notFound) {
      return (
        <AppEmptyState
          icon={SearchX}
          title={CHARGING_COPY.notFound}
          description={fromScan ? CHARGING_COPY.notFoundBody : CHARGING_COPY.notFoundFromStation}
          actionLabel={exit.label}
          actionIcon={exit.icon}
          onAction={exit.go}
        />
      );
    }
    if (summary.failed) {
      return (
        <View style={{ gap: t.space[2] }}>
          <AppErrorState
            title={CHARGING_COPY.loadError}
            message={summary.errorMessage}
            onRetry={summary.retry}
            retryLabel={CHARGING_COPY.retry}
          />
          {fromScan ? <AppButton label={exit.label} variant="ghost" onPress={exit.go} /> : null}
        </View>
      );
    }
    if (!charger) {
      return (
        <View testID="charging-loading" style={{ gap: t.space[3] }}>
          <AppSkeleton height={t.space[12] * 3} radius={t.radius.card} />
          <AppSkeleton height={t.space[12] + t.space[6]} radius={t.radius.card} />
          <AppSkeleton height={t.space[12] * 4} radius={t.radius.card} />
        </View>
      );
    }

    const cards = [
      <ChargerCard key="charger" charger={charger} startable={summary.startable} />,
      <VehicleRow
        key="vehicle"
        vehicle={vehicle.vehicle}
        loading={vehicle.loading}
        onPress={vehicle.vehicles.length ? vehicle.openSheet : addVehicle}
      />,
      <ChargeInputCard
        key="input"
        mode={summary.mode}
        modes={summary.modes}
        onMode={summary.setMode}
        inputs={summary.inputs}
        estimate={summary.estimate}
        gstPercent={charger.gstPercent}
        batteryEnabled={!!vehicle.vehicle?.capacityKwh}
        minError={summary.tooLittle ? CHARGING_COPY.minimum(formatPaise(summary.minPaise)) : null}
        onAmount={summary.setAmount}
        onEnergy={summary.setEnergy}
        onStep={summary.step}
        onBattery={summary.setBattery}
        onPickTarget={summary.pickTarget}
      />,
      <EstimateCard
        key="estimate"
        estimate={summary.estimate}
        gstPercent={charger.gstPercent}
        range={summary.mode === 'battery' ? summary.inputs.battery : null}
        powerKw={charger.capacityKw}
      />,
    ];
    return cards.map((card, index) => (
      <Animated.View key={card.key} entering={riseIn(index + 1)}>
        {card}
      </Animated.View>
    ));
  };

  return (
    <AppScreen
      scroll
      refreshing={summary.refreshing}
      onRefresh={summary.missing ? undefined : summary.refresh}
      header={<SetupHeader onHelp={summary.help} />}
      contentStyle={{ gap: t.space[3], paddingTop: t.space[1] }}
      footer={
        charger ? (
          <StartFooter
            balancePaise={summary.balancePaise}
            totalPaise={summary.estimate.totalPaise}
            enabled={summary.canStart}
            onStart={summary.start}
            onAddMoney={summary.addMoney}
          />
        ) : null
      }
    >
      {body()}

      <VehicleSheet
        open={vehicle.sheetOpen}
        vehicles={vehicle.vehicles}
        selectedId={vehicle.vehicle?.id ?? null}
        onPick={vehicle.pick}
        onAdd={addVehicle}
        onClose={vehicle.closeSheet}
      />
      <InsufficientBalanceSheet
        open={summary.shortfallOpen}
        balancePaise={summary.balancePaise}
        totalPaise={summary.estimate.totalPaise}
        shortfallPaise={summary.shortfallPaise}
        topUpPaise={summary.topUpPaise}
        onTopUp={summary.topUp}
        onClose={summary.closeShortfall}
      />
      <PreparingSheet
        phase={summary.preparing.phase}
        chargerLine={summary.preparing.chargerLine}
        chargerId={summary.preparing.chargerId}
        error={summary.preparing.error}
        secondsLeft={summary.preparing.secondsLeft}
        onRetry={summary.preparing.retry}
        onKeepWaiting={summary.preparing.keepWaiting}
        onClose={summary.preparing.close}
      />
    </AppScreen>
  );
};

export default ChargingSummaryScreen;
