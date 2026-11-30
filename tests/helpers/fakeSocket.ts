// A socket.io stand-in for tests: records emits, lets a test push server events and drops.
type Handler = (...args: unknown[]) => void;

export const createFakeSocket = () => {
  const handlers = new Map<string, Set<Handler>>();
  const anyHandlers = new Set<Handler>();

  const fire = (event: string, ...args: unknown[]) => {
    handlers.get(event)?.forEach(h => h(...args));
  };

  const socket = {
    connected: false,
    emitted: [] as { event: string; args: unknown[] }[],
    connect: jest.fn(() => {
      if (socket.connected) return;
      socket.connected = true;
      fire('connect');
    }),
    disconnect: jest.fn(() => {
      if (!socket.connected) return;
      socket.connected = false;
      fire('disconnect', 'io client disconnect');
    }),
    emit: jest.fn((event: string, ...args: unknown[]) => {
      socket.emitted.push({ event, args });
    }),
    on: jest.fn((event: string, handler: Handler) => {
      if (!handlers.has(event)) handlers.set(event, new Set());
      handlers.get(event)?.add(handler);
    }),
    off: jest.fn((event: string, handler: Handler) => {
      handlers.get(event)?.delete(handler);
    }),
    onAny: jest.fn((handler: Handler) => anyHandlers.add(handler)),
    offAny: jest.fn((handler: Handler) => anyHandlers.delete(handler)),
    // test controls
    serverEmit: (event: string, ...args: unknown[]) => {
      anyHandlers.forEach(h => h(event, ...args));
      fire(event, ...args);
    },
    drop: () => {
      socket.connected = false;
      fire('disconnect', 'transport close');
    },
    listeners: (event: string) => handlers.get(event)?.size ?? 0,
    reset: () => {
      handlers.clear();
      anyHandlers.clear();
      socket.connected = false;
      socket.emitted = [];
    },
  };
  return socket;
};

export const fakeSocket = createFakeSocket();
export const joinedRooms = () =>
  fakeSocket.emitted.filter(e => e.event === 'join').map(e => e.args[0]);
