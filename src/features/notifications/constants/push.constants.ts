// Android channels, as the old app named them (people may have tuned them in Settings).
export const PUSH_CHANNELS = [
  { id: 'default', name: 'General', high: false },
  { id: 'charging-start-channel', name: 'Charging Started', high: false },
  { id: 'charging-end-channel', name: 'Charging Completed', high: true },
  { id: 'charging-soc-channel', name: 'Charging Percentage', high: true },
  { id: 'offers-channel', name: 'Offers', high: true },
] as const;

export type PushChannelId = (typeof PUSH_CHANNELS)[number]['id'];

// `data.type` values the backend sends (the old app's list).
export const PUSH_TYPES = {
  chargingStart: 'charging-start',
  chargingEnd: 'charging-end',
  chargingSoc: 'charging-soc',
  offers: 'Offers',
} as const;

export const PUSH_HREF = {
  session: '/(app)/charging/[sessionId]',
  summary: '/(app)/charging/[sessionId]/summary',
  history: '/(app)/charging/history',
  notifications: '/(app)/notifications',
} as const;
