import { useLocalSearchParams } from 'expo-router';

import { AutoChargeVehicleScreen } from '@/features/charging';

export default function AutoChargeRoute() {
  const { macId } = useLocalSearchParams<{ macId?: string }>();
  return <AutoChargeVehicleScreen macId={macId ?? ''} />;
}
