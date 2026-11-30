import { useLocalSearchParams } from 'expo-router';

import { ActiveChargingScreen } from '@/features/charging';

export default function ActiveChargingRoute() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  return <ActiveChargingScreen sessionId={sessionId ?? ''} />;
}
