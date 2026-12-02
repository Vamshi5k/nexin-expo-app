import { APP_ENV } from '@/core/config';

import type { BatteryRange, ChargeMode } from '../types/charging.types';

export const CHARGING_HREF = {
  map: '/(app)/(tabs)/home',
  addVehicle: '/(app)/vehicles/add',
  summary: '/(app)/charging-summary',
  scan: '/(app)/scan',
  session: '/(app)/charging/[sessionId]',
  sessionSummary: '/(app)/charging/[sessionId]/summary',
  autoCharge: '/(app)/auto-charge',
  history: '/(app)/charging/history',
} as const;

export const RESUME_COPY = {
  one: 'Charging in progress',
  live: (time: string) => `Charging · ${time}`,
  page: (index: number, total: number) => `Charging in progress, ${index} of ${total}`,
  view: 'View',
  hint: 'Opens the live charging screen',
} as const;

// Re-check running sessions on navigation at most this often.
export const RUNNING_STALE_MS = 10_000;

// TODO(backend): #30, the exact charger QR format. The old app reads
// `<host>/charger-details/<chargerId>?connectorId=<n>`.
export const QR_CHARGER_SEGMENT = 'charger-details';
export const QR_CONNECTOR_PARAM = 'connectorId';

// Tells Charging Summary the ids came from a scan, so its error states offer the scanner again.
export const SCAN_SOURCE = 'scan';
// Share of the screen width the scan window takes.
export const SCAN_FRAME_RATIO = 0.72;

export const SCANNER_COPY = {
  title: 'QR Scanner',
  hint: 'Align QR code within the frame',
  close: 'Close',
  torchOn: 'Turn on flashlight',
  torchOff: 'Turn off flashlight',
  askLabel: 'Camera Permission',
  askTitle: 'Scan QR Codes Instantly',
  askBody: (app: string) =>
    `${app} uses your camera to scan QR codes in real time. No images are stored or transmitted.`,
  allow: 'Allow Camera',
  blockedLabel: 'Access Required',
  blockedTitle: 'Enable Camera Access',
  blockedBody: (app: string) =>
    `Camera access was previously denied. Open Settings and enable camera for ${app} to continue.`,
  openSettings: 'Open Settings',
  settingsPath: (app: string) => `Settings › ${app} › Camera`,
  notNow: 'Not now',
  invalidTitle: 'Not a charger QR code',
  invalidBody: "Scan the QR code on the charger's screen or label.",
  scanAgain: 'Scan again',
} as const;

// The old app's default range.
export const BATTERY_DEFAULT: BatteryRange = { start: 25, end: 80 };
export const BATTERY_STEP = 5;
export const BATTERY_MAX = 100;
export const BATTERY_TARGETS = [50, 60, 80, 100];

export const AMOUNT_STEP_RUPEES = 50;
export const ENERGY_STEP_KWH = 1;

export const AMOUNT_MAX_LENGTH = 7;
export const ENERGY_MAX_LENGTH = 6;

// Development builds only until a real charger has been tested; release builds keep the toast.
export const START_CHARGING_ENABLED = APP_ENV === 'development';

export const MODE_LABEL: Record<ChargeMode, string> = {
  amount: 'Amount',
  energy: 'Energy',
  battery: 'Battery %',
};

export const CHARGING_COPY = {
  title: 'Charger Details',
  help: 'Help',
  modesLabel: 'Charge by',
  connector: (id: string) => `Connector ${id}`,
  ready: 'Plug in your vehicle, then tap start',
  type: 'Type',
  power: 'Power',
  plug: 'Plug',
  rate: 'Rate',
  howMuch: 'How much to charge?',
  increase: 'Increase',
  decrease: 'Decrease',
  approxKwh: (kwh: string, gst: string) => `≈ ${kwh} kWh incl. ${gst}% GST`,
  approxAmount: (amount: string, gst: string) => `≈ ${amount} incl. ${gst}% GST`,
  minimum: (amount: string) => `Minimum amount is ${amount}`,
  youGet: "You'll get",
  minutes: 'minutes',
  batteryTile: 'Battery',
  busy: 'This connector is busy right now',
  outOfService: 'This connector is out of service right now',
  vehicle: 'Vehicle',
  noVehicle: 'Add a vehicle',
  noVehicleHint: 'For battery estimates',
  changeVehicle: 'Change vehicle',
  battery: (kwh: number) => `${kwh} kWh`,
  enterAmount: 'Enter Amount',
  enterUnits: 'Enter Units',
  amountPlaceholder: '0',
  unitsPlaceholder: '0',
  kwh: 'kWh',
  current: 'Current',
  target: 'Target',
  quickTarget: 'Quick target',
  batteryLabel: 'Battery range',
  batteryNeedsVehicle: 'Add a vehicle with its battery size to charge by battery %.',
  showBreakdown: 'Show price breakdown',
  hideBreakdown: 'Hide price breakdown',
  chargingCost: 'Charging Cost',
  cgst: (rate: string) => `CGST (${rate}%)`,
  sgst: (rate: string) => `SGST (${rate}%)`,
  gst: (rate: string) => `GST (${rate}%)`,
  tax: 'Tax',
  total: 'Total to pay',
  wallet: 'Wallet balance',
  addMoneyLink: 'Add money',
  payAndStart: (amount: string) => `Pay ${amount} & start`,
  payAndStartEmpty: 'Pay & start',
  start: 'Start Charging',
  startWith: (amount: string) => `Start Charging · ${amount}`,
  startSoon: 'Starting a session from the app is coming in the next update.',
  loadError: "Couldn't load charger",
  missing: 'This charger link is incomplete. Pick a connector from the station.',
  backToMap: 'Find a station',
  notFound: 'Charger not found',
  notFoundBody: "We couldn't find this charger or connector. Check the QR code and scan again.",
  notFoundFromStation: "This connector isn't available any more. Pick another from the station.",
  scanAgain: 'Scan again',
  retry: 'Retry',
  vehiclesError: "Couldn't load your vehicles. Battery estimates may be off.",
  selectVehicle: 'Select vehicle',
  selectVehicleBody: 'Battery estimates use the vehicle you pick.',
  primary: 'Primary',
  noVehicles: 'No vehicles yet',
  noVehiclesBody: 'Add your vehicle to see battery estimates.',
  addVehicle: 'Add vehicle',
  insufficientTitle: 'Insufficient Balance',
  insufficientBody: "Your wallet doesn't have enough funds to start this charging session.",
  walletBalance: 'Wallet balance',
  chargingCostRow: 'Charging cost',
  amountNeeded: 'Amount needed',
  cancel: 'Cancel',
  addMoney: (amount: string) => `Add ${amount}`,
} as const;

export const SESSION_COPY = {
  title: 'Charging',
  elapsed: 'Elapsed',
  amountSoFar: 'Amount so far',
  of: (limit: string) => `of ${limit}`,
  energyConsumed: 'Energy consumed',
  energyDelivered: 'Energy delivered',
  powerOffered: 'Power offered',
  evDemand: 'EV demand',
  amount: 'Amount',
  batteryLevel: 'Battery level',
  initialCharge: 'Initial charge',
  startedTime: 'Started time',
  gst: (gst: string) => `incl. ${gst}% GST`,
  connector: (id: string) => `Connector ${id}`,
  live: 'Charging',
  reconnecting: 'Reconnecting',
  stopping: 'Stopping',
  completed: 'Completed',
  failed: 'Stopped',
  completedTitle: 'Session completed',
  completedBody: 'This charging session has stopped.',
  liveNote: 'Updates live from the charger',
  reconnectingNote: 'Reconnecting to live updates',
  loadError: "Couldn't load this session",
  retry: 'Retry',
} as const;

export const STOP_COPY = {
  stop: 'Stop charging',
  stopping: 'Stopping…',
  confirmTitle: 'Stop charging?',
  confirmBody: (amount: string, kwh: string) =>
    `You'll pay for what you've used so far: ${amount} for ${kwh} kWh.`,
  confirm: 'Stop now',
  keepCharging: 'Keep charging',
  slowTitle: 'Still stopping',
  slowBody: "The charger hasn't confirmed yet. Check the charger, or try again.",
  retry: 'Try again',
  stoppedByCharger: 'Charging stopped',
  done: 'Done',
} as const;

export const PREPARING_COPY = {
  startingTitle: 'Starting charger',
  startingBody: 'Sending your request to the charger.',
  waitingTitle: 'Waiting for the charger',
  waitingBody: 'The charger is getting ready. This can take up to a minute and a half.',
  stepSent: 'Request sent',
  stepConfirm: 'Charger confirms',
  timeLeft: (time: string) => `${time} left`,
  keepOpen: 'Keep the app open while the charger gets ready',
  startedTitle: 'Charging started',
  startedBody: (charger: string) => `${charger} has started charging your vehicle.`,
  done: 'Done',
  failedTitle: "Couldn't start charging",
  retry: 'Try again',
  timeoutTitle: "The charger hasn't responded",
  timeoutBody:
    "The charger didn't respond in time. Check the cable is plugged in. If the charger starts later, the session will appear in Charging History.",
  keepWaiting: 'Keep waiting',
  close: 'Close',
} as const;

export const SUMMARY_COPY = {
  title: 'Charging Session Summary',
  completeTitle: 'Charging Complete',
  stoppedTitle: 'Charging Stopped',
  subtitle: (station: string, charger: string, type: string | null) =>
    `${[station, charger].filter(Boolean).join(' · ')}${type ? ` (${type})` : ''}`,
  totalPaid: 'Total Paid',
  rate: (rate: string) => `${rate} per kWh`,
  gst: (gst: string) => `incl. ${gst}% GST`,
  duration: 'Duration',
  energyUsed: 'Energy Used',
  battery: 'Battery',
  batteryRange: (start: number, end: number) => `${start}% → ${end}%`,
  connector: 'Connector',
  support: 'Support',
  notAvailable: 'Not Available',
  callError: "Couldn't start the call",
  downloadReceipt: 'Download Receipt',
  downloading: 'Preparing receipt…',
  goBack: 'Go Back',
  loadError: "Couldn't load this session",
  retry: 'Retry',
  stillChargingTitle: 'Still charging',
  stillChargingBody: 'This session is still running. Its summary is ready once it ends.',
  viewLive: 'View live session',
} as const;

// TODO(backend): BLUEPRINT C6, the old app sent PUT from the sheet and POST from the Auto Charge
// Vehicle screen. Both use this until the backend confirms one (OPEN_QUESTIONS #40).
export const AUTO_CHARGE_METHOD: 'put' | 'post' = 'put';
// The `type` query parameter the old app sent when linking a MAC to a vehicle.
export const AUTO_CHARGE_TYPE = 'Charging';
export const AUTO_CHARGE_MAX_AMOUNT_LENGTH = 6;

export const AUTO_CHARGE_COPY = {
  button: 'Add Vehicle Auto Charge',
  sheetTitle: 'Select Vehicle',
  sheetBody: 'Choose a vehicle to enable automatic charging on this station.',
  selected: 'Selected',
  autoCharge: 'Auto Charge',
  emptyTitle: 'No Vehicles Added',
  emptyBody: 'Add a vehicle to enable Auto Charge.',
  noneSelected: 'No vehicle selected',
  addNew: 'Add New Vehicle',
  confirm: 'Confirm',
  pickFirst: 'Please select a vehicle',
  enabled: 'Auto charge enabled successfully',
  vehiclesError: 'Failed to fetch vehicles',
  title: 'Auto Charge Vehicle',
  brand: 'Brand',
  brandPlaceholder: 'Select your vehicle brand',
  model: 'Model',
  modelPlaceholder: 'Select your vehicle model',
  modelNeedsBrand: 'Select a brand first',
  search: 'Search...',
  noResults: 'No Results Found',
  macId: 'MAC ID',
  macIdPlaceholder: 'e.g. AA:BB:CC:DD:EE:FF',
  regNo: 'Registration Number',
  maxAmount: 'Max Amount',
  maxAmountPlaceholder: 'e.g. 500',
  submit: 'Add Vehicle',
  brandsError: 'Failed to load brands',
  modelsError: 'Failed to load models',
  brandRequired: 'Brand is required',
  modelRequired: 'Model is required',
  regNoRequired: 'Registration number is required',
  macIdRequired: 'MAC ID is required',
  maxAmountInvalid: 'Must be a valid number',
  noVehicle: 'Vehicle data incomplete. Please re-add vehicle.',
  retry: 'Retry',
} as const;
