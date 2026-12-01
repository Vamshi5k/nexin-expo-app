import 'expo-router/entry';

import { registerBackgroundPush } from '@/features/notifications';

// Firebase's background handler is registered at load, outside React: a push can start the
// app in the background with no screen mounted.
registerBackgroundPush();
