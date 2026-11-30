import { View } from 'react-native';

import { GuardedStack } from '@/features/auth';
import { ResumeChargingOverlay } from '@/features/charging';

export default function AppLayout() {
  return (
    <View style={{ flex: 1 }}>
      <GuardedStack group="app" />
      <ResumeChargingOverlay />
    </View>
  );
}
