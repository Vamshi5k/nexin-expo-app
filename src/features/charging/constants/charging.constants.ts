import type { BatteryRange, ChargeMode } from '../types/charging.types';

export const CHARGING_HREF = {
  map: '/(app)/(tabs)/home',
  addVehicle: '/(app)/vehicles/add',
} as const;

// The old app started at 25 → 80 %; the slider moves in 5 % steps up to a full battery.
export const BATTERY_DEFAULT: BatteryRange = { start: 25, end: 80 };
export const BATTERY_STEP = 5;
export const BATTERY_MAX = 100;
export const BATTERY_TARGETS = [50, 60, 80, 100];

export const AMOUNT_MAX_LENGTH = 7;
export const ENERGY_MAX_LENGTH = 6;

// TODO(phase-6b): POST /ocpp/start, the socket and the Preparing sheet come next. Until then a
// driver with enough balance is told so instead of starting a real charger.
export const START_CHARGING_ENABLED = false;

export const MODE_LABEL: Record<ChargeMode, string> = {
  amount: 'Amount',
  energy: 'kWh',
  battery: 'Battery',
};

export const CHARGING_COPY = {
  title: 'Charging Summary',
  subtitle: 'Choose how much to charge',
  modesLabel: 'Charge by',
  connector: (id: string) => `Connector ${id}`,
  ready: 'Plug in your vehicle, then start',
  busy: 'This connector is busy right now',
  vehicle: 'Vehicle',
  noVehicle: 'Add a vehicle',
  noVehicleHint: 'For battery estimates',
  changeVehicle: 'Change vehicle',
  battery: (kwh: number) => `${kwh} kWh battery`,
  enterAmount: 'Enter Amount',
  enterUnits: 'Enter Units',
  amountPlaceholder: '0',
  unitsPlaceholder: '0',
  kwh: 'kWh',
  ratePerUnit: (rate: string) => `1 kWh ≈ ${rate} at this station`,
  current: 'Current',
  target: 'Target',
  quickTarget: 'Quick target',
  batteryLabel: 'Battery range',
  batteryNeedsVehicle: 'Add a vehicle with its battery size to charge by battery %.',
  estimate: 'Estimated Charging',
  estimateBattery: 'Battery',
  estimateUnits: 'Units',
  estimateAmount: 'Amount',
  breakdown: 'Price Breakdown',
  showBreakdown: 'Show price breakdown',
  hideBreakdown: 'Hide price breakdown',
  chargingCost: 'Charging Cost',
  subtotal: 'Subtotal',
  cgst: (rate: string) => `CGST (${rate}%)`,
  sgst: (rate: string) => `SGST (${rate}%)`,
  gst: (rate: string) => `GST (${rate}%)`,
  total: 'Total to Pay',
  wallet: 'Wallet',
  start: 'Start Charging',
  startWith: (amount: string) => `Start Charging · ${amount}`,
  startSoon: 'Starting a session from the app is coming in the next update.',
  loadError: "Couldn't load charger",
  missing: 'This charger link is incomplete. Pick a connector from the station.',
  backToMap: 'Find a station',
  retry: 'Retry',
  vehiclesError: "Couldn't load your vehicles. Battery estimates may be off.",
  selectVehicle: 'Select Vehicle',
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
