import type { Href } from 'expo-router';

import { PUSH_HREF, PUSH_TYPES, type PushChannelId } from '../constants/push.constants';

const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : null);

// Where a tapped push goes. A charging push opens that session when it names one (#44);
// without a session id it opens Charging History. Everything else opens Notifications.
export function pushRoute(data: Record<string, unknown> | undefined): Href {
  const type = text(data?.type);
  const sessionId = text(data?.sessionId);

  if (type === PUSH_TYPES.chargingStart || type === PUSH_TYPES.chargingSoc) {
    return sessionId
      ? { pathname: PUSH_HREF.session, params: { sessionId } }
      : { pathname: PUSH_HREF.history, params: { filter: 'active' } };
  }
  if (type === PUSH_TYPES.chargingEnd) {
    return sessionId
      ? { pathname: PUSH_HREF.summary, params: { sessionId } }
      : PUSH_HREF.history;
  }
  return PUSH_HREF.notifications;
}

export function pushChannel(data: Record<string, unknown> | undefined): PushChannelId {
  switch (text(data?.type)) {
    case PUSH_TYPES.chargingStart:
      return 'charging-start-channel';
    case PUSH_TYPES.chargingEnd:
      return 'charging-end-channel';
    case PUSH_TYPES.chargingSoc:
      return 'charging-soc-channel';
    case PUSH_TYPES.offers:
      return 'offers-channel';
    default:
      return 'default';
  }
}

// "<account>:<token>": the pair last sent to the API.
export const sentKey = (accountId: string, token: string) => `${accountId}:${token}`;
