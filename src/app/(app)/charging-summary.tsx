import { useLocalSearchParams } from 'expo-router';

import { ChargingSummaryScreen } from '@/features/charging';

export default function ChargingSummaryRoute() {
  const { chargerId, connectorId, from } = useLocalSearchParams<{
    stationId?: string;
    chargerId?: string;
    connectorId?: string;
    from?: string;
  }>();
  return (
    <ChargingSummaryScreen
      chargerId={chargerId}
      connectorId={connectorId}
      fromScan={from === 'scan'}
    />
  );
}
