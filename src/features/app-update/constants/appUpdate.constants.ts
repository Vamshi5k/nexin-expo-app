// Play Console update priority from which an update can't be put off.
export const FORCED_PRIORITY = 4;

// The prompt waits while one of these is open: a live session, starting one, or paying.
export const BUSY_ROUTES = [/^\/charging\/(?!history)/, /^\/charging-summary/, /^\/wallet\/add/];

export const UPDATE_COPY = {
  title: 'Update Available',
  version: (version: string) => `Version ${version}`,
  body: 'A newer version of the app is available. Please update to get the latest features and improvements.',
  forcedBody: 'This version is no longer supported. Please update to keep using the app.',
  later: 'Later',
  update: 'Update Now',
  storeError: 'Unable to open the store',
} as const;
