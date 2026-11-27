import { View } from 'react-native';

import { router } from 'expo-router';
import { Unplug } from 'lucide-react-native';
import Animated from 'react-native-reanimated';

import { AppEmptyState, AppErrorState, AppScreen, AppSkeleton } from '@/shared/components';

import ChargeInputCard from '../components/ChargeInputCard';
import ChargerCard from '../components/ChargerCard';
import EstimateCard from '../components/EstimateCard';
import InsufficientBalanceSheet from '../components/InsufficientBalanceSheet';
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
};

// Charging Summary (BLUEPRINT C2): the charger, the vehicle, how much to charge and what it
// costs, with Start and the wallet balance pinned at the bottom.
const ChargingSummaryScreen = ({ chargerId, connectorId }: ChargingSummaryScreenProps) => {
  const t = useTheme();
  const summary = useChargingSummary({ chargerId, connectorId });
  const { charger, vehicle } = summary;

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
          actionLabel={CHARGING_COPY.backToMap}
          onAction={() => router.replace(CHARGING_HREF.map)}
        />
      );
    }
    if (summary.failed) {
      return (
        <AppErrorState
          title={CHARGING_COPY.loadError}
          message={summary.errorMessage}
          onRetry={summary.retry}
          retryLabel={CHARGING_COPY.retry}
        />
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
    </AppScreen>
  );
};

export default ChargingSummaryScreen;
