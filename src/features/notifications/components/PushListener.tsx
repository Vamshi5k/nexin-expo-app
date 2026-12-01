import { usePushNotifications } from '../hooks/usePushNotifications';

// Mounted once at the root so push works on every screen; it draws nothing.
const PushListener = () => {
  usePushNotifications();
  return null;
};

export default PushListener;
