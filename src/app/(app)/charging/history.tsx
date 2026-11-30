import { useLocalSearchParams } from 'expo-router';

import { ChargingHistoryScreen } from '@/features/history';

export default function ChargingHistoryRoute() {
  const { filter } = useLocalSearchParams<{ filter?: string }>();
  return <ChargingHistoryScreen initialTab={filter === 'active' ? 'active' : 'all'} />;
}
