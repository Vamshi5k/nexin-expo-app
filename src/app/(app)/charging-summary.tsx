import { useLocalSearchParams } from 'expo-router';

import { ChargingSummaryScreen } from '@/features/charging';

export default function ChargingSummaryRoute() {
  const { chargerId, connectorId } = useLocalSearchParams<{
    stationId?: string;
    chargerId?: string;
    connectorId?: string;
  }>();
  return <ChargingSummaryScreen chargerId={chargerId} connectorId={connectorId} />;
}
