import { Stack, useLocalSearchParams } from 'expo-router';

import { SessionSummaryScreen } from '@/features/charging';

export default function SessionSummaryRoute() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();

  return (
    <>
      {/* Swiping back would land on the screen that started this charge. */}
      <Stack.Screen options={{ gestureEnabled: false }} />
      <SessionSummaryScreen sessionId={sessionId ?? ''} />
    </>
  );
}
