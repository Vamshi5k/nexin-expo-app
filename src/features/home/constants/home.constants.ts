export const TAB_LABELS = {
  map: 'Map',
  stations: 'Stations',
  scan: 'Scan',
  wallet: 'Wallet',
  profile: 'Profile',
} as const;

export const SCAN_HREF = '/(app)/scan';

// The tab route behind the Scan button; it never opens.
export const SCAN_ROUTE = 'scanner';
