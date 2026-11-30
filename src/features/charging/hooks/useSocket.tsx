import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import NetInfo from '@react-native-community/netinfo';

import { useAuth } from '@/features/auth';

import { env } from '@/core/config';
import { log } from '@/core/log';
import { sessionStore } from '@/core/session';
import { createSocket, type SocketClient } from '@/core/socket';

import {
  CHARGING_LOG,
  SOCKET_EVENTS,
  type SocketListenEvent,
} from '../constants/protocol.constants';

type SocketHandler = (payload: unknown) => void;

type SocketContextType = {
  connected: boolean;
  join: (room: string) => void;
  subscribe: (event: SocketListenEvent, handler: SocketHandler) => () => void;
};

const SocketContext = createContext<SocketContextType | undefined>(undefined);

const getToken = () => sessionStore.getState().tokens?.accessToken ?? null;

// Connected while a consumer is signed in, gone on logout. Rooms are joined again after every
// reconnect (the old app lost them when the connection dropped).
export const SocketProvider = ({ children }: { children: ReactNode }) => {
  const { mode, user } = useAuth();
  const userId = mode === 'consumer' ? (user?.id ?? null) : null;
  const socketRef = useRef<SocketClient | null>(null);
  const rooms = useRef(new Set<string>());
  const [connected, setConnected] = useState(false);

  const socket = useCallback(() => {
    socketRef.current ??= createSocket(env.SOCKET_URL, getToken);
    return socketRef.current;
  }, []);

  useEffect(() => {
    if (!userId) return;

    const client = socket();
    const joined = rooms.current;
    // Screens' effects run before this one, so rooms they joined are already here; keep them.
    joined.delete(userId);

    const onConnect = () => {
      setConnected(true);
      const all = [userId, ...joined];
      log.info(`${CHARGING_LOG} socket connected`, { rooms: all });
      all.forEach(room => client.emit(SOCKET_EVENTS.join, room));
    };
    const onDisconnect = (reason: string) => {
      setConnected(false);
      log.info(`${CHARGING_LOG} socket disconnected`, { reason });
    };
    const onError = (error: Error) =>
      log.info(`${CHARGING_LOG} socket error`, { error: error.message });
    const onAny = (event: string, ...payload: unknown[]) =>
      log.info(`${CHARGING_LOG} socket <- ${event}`, payload.length > 1 ? payload : payload[0]);

    client.on('connect', onConnect);
    client.on('disconnect', onDisconnect);
    client.on('connect_error', onError);
    if (__DEV__) client.onAny(onAny);
    client.connect();

    // Back online: reconnect now instead of waiting for the next retry.
    const stopNetInfo = NetInfo.addEventListener(state => {
      if (state.isConnected && !client.connected) client.connect();
    });

    return () => {
      stopNetInfo();
      client.off('connect', onConnect);
      client.off('disconnect', onDisconnect);
      client.off('connect_error', onError);
      if (__DEV__) client.offAny(onAny);
      client.disconnect();
      joined.clear();
      setConnected(false);
    };
  }, [userId, socket]);

  const join = useCallback(
    (room: string) => {
      if (!userId || !room || room === userId || rooms.current.has(room)) return;

      rooms.current.add(room);
      const client = socket();
      if (client.connected) client.emit(SOCKET_EVENTS.join, room);
      log.info(`${CHARGING_LOG} socket -> ${SOCKET_EVENTS.join}`, { room });
    },
    [userId, socket],
  );

  const subscribe = useCallback(
    (event: SocketListenEvent, handler: SocketHandler) => {
      const client = socket();
      client.on(event, handler);
      return () => {
        client.off(event, handler);
      };
    },
    [socket],
  );

  const value = useMemo(() => ({ connected, join, subscribe }), [connected, join, subscribe]);

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) throw new Error('useSocket must be used inside SocketProvider');
  return context;
};
