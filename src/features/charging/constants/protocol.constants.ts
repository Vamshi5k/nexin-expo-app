// The charging protocol in one place: socket events, session status codes and timeouts.
// Event names come from the old app (BLUEPRINT "Socket.IO"); their payloads are not documented
// and are logged in dev builds to be recorded in OPEN_QUESTIONS #34.

export const SOCKET_EVENTS = {
  // emit: subscribe to a room (user id on connect, then charger id, then session id)
  join: 'join',
  // listen
  startTransaction: 'StartTransaction',
  status: 'status',
  meterValue: 'meterValue',
  stopTransaction: 'StopTransaction',
} as const;

export type SocketListenEvent = Exclude<
  (typeof SOCKET_EVENTS)[keyof typeof SOCKET_EVENTS],
  typeof SOCKET_EVENTS.join
>;

// TODO(backend): #27. The blueprint says 1 = completed, 2 = in progress; the old app treated 0
// as in progress and anything else as failed. Until confirmed, 0 and 2 both count as active.
export const SESSION_STATUS = {
  completed: [1],
  active: [0, 2],
} as const;

// How long the Preparing sheet waits for StartTransaction (the old app's value).
export const START_TIMEOUT_MS = 90_000;

// Active Charging re-fetches this often while the socket is down (meterValue can't arrive).
export const SESSION_POLL_MS = 15_000;

// After Stop: re-check the session this often, and say it is slow after this long. The old app
// waited for StopTransaction forever.
export const STOP_POLL_MS = 3_000;
export const STOP_TIMEOUT_MS = 60_000;

// Prefix for the dev-only charging logs (socket events, start/stop responses).
export const CHARGING_LOG = '[charging]';
