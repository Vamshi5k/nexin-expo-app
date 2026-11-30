import { io, type Socket } from 'socket.io-client';

export type SocketClient = Socket;

export const SOCKET_RECONNECT_DELAY_MS = 2_000;
export const SOCKET_RECONNECT_DELAY_MAX_MS = 10_000;

// One client per app run. It retries forever (the old app gave up after 5 tries) and reads the
// current token on every (re)connect, so a refreshed token is used. Rooms live in the caller.
export function createSocket(url: string, getToken: () => string | null): SocketClient {
  return io(url, {
    autoConnect: false,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: SOCKET_RECONNECT_DELAY_MS,
    reconnectionDelayMax: SOCKET_RECONNECT_DELAY_MAX_MS,
    // TODO(backend): the old app sent no auth; whether the server reads this is OPEN_QUESTIONS #34.
    auth: cb => cb({ token: getToken() }),
  });
}
