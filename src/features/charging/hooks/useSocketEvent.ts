import { useEffect, useEffectEvent } from 'react';

import { useSocket } from './useSocket';
import type { SocketListenEvent } from '../constants/protocol.constants';

// Listens while mounted and removes only its own handler (the old app's socket.off(event)
// removed every listener). The latest handler is always used, so callers needn't memoise it.
export const useSocketEvent = (event: SocketListenEvent, handler: (payload: unknown) => void) => {
  const { subscribe } = useSocket();
  const onEvent = useEffectEvent(handler);

  useEffect(() => subscribe(event, payload => onEvent(payload)), [event, subscribe]);
};
