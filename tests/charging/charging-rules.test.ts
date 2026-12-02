import { apiError } from '@/core/api';
import {
  chargerNotFound,
  isChargerNotFound,
  isMissingConnector,
  toChargerSummary,
} from '@/features/charging/api/charging.api';
import { BATTERY_DEFAULT } from '@/features/charging/constants/charging.constants';
import type { ChargeInputs } from '@/features/charging/types/charging.types';
import {
  batteryAfter,
  cleanDecimal,
  estimate,
  minutesFor,
  belowMinimum,
  snapRange,
  stepAmount,
  stepValue,
  topUpFor,
} from '@/features/charging/utils/pricing';
import { taxLines } from '@/shared/utils/money';

const inputs = (over: Partial<ChargeInputs> = {}): ChargeInputs => ({
  amount: '',
  energy: '',
  battery: BATTERY_DEFAULT,
  ...over,
});

const RATE = 1899;
const GST = 18;

describe('estimate (the old app maths, in paise)', () => {
  it('Amount: the total includes GST, the cost is worked back from it', () => {
    const e = estimate({
      mode: 'amount',
      inputs: inputs({ amount: '500' }),
      ratePaise: RATE,
      gstPercent: GST,
      capacityKwh: 50,
    });
    expect(e.totalPaise).toBe(50000);
    expect(e.basePaise).toBe(42373);
    expect(e.taxPaise).toBe(7627);
    expect(e.kwh).toBeCloseTo(22.313, 3);
    expect(e.batteryGain).toBeCloseTo(44.63, 2);
    expect(e.targetPercent).toBeNull();
  });

  it('kWh: units times the rate, then GST', () => {
    const e = estimate({
      mode: 'energy',
      inputs: inputs({ energy: '10' }),
      ratePaise: RATE,
      gstPercent: GST,
      capacityKwh: null,
    });
    expect(e.basePaise).toBe(18990);
    expect(e.totalPaise).toBe(22408);
    expect(e.batteryGain).toBeNull();
  });

  it('Battery: the gain of the vehicle battery, and the target to send', () => {
    const e = estimate({
      mode: 'battery',
      inputs: inputs({ battery: { start: 25, end: 80 } }),
      ratePaise: RATE,
      gstPercent: GST,
      capacityKwh: 500,
    });
    expect(e.kwh).toBe(275);
    expect(e.totalPaise).toBe(616226);
    expect(e.batteryGain).toBe(55);
    expect(e.targetPercent).toBe(80);
  });

  it('Battery without a battery size estimates nothing', () => {
    const e = estimate({
      mode: 'battery',
      inputs: inputs(),
      ratePaise: RATE,
      gstPercent: GST,
      capacityKwh: null,
    });
    expect(e.totalPaise).toBe(0);
    expect(e.batteryGain).toBeNull();
    expect(e.targetPercent).toBeNull();
  });

  it('empty or junk input is zero, and a free rate gives no units', () => {
    expect(
      estimate({
        mode: 'amount',
        inputs: inputs({ amount: 'abc' }),
        ratePaise: RATE,
        gstPercent: GST,
        capacityKwh: 40,
      }).totalPaise,
    ).toBe(0);
    expect(
      estimate({
        mode: 'amount',
        inputs: inputs({ amount: '100' }),
        ratePaise: 0,
        gstPercent: GST,
        capacityKwh: 40,
      }).kwh,
    ).toBe(0);
  });
});

describe('helpers', () => {
  it('cleanDecimal keeps digits, one point and two decimals', () => {
    expect(cleanDecimal('1,2a0.555', 10)).toBe('120.55');
    expect(cleanDecimal('1.2.3', 10)).toBe('1.23');
    expect(cleanDecimal('123456789', 5)).toBe('12345');
  });

  it('taxLines splits GST into CGST and SGST, or keeps one line', () => {
    expect(taxLines(7627, 18, 'GST_SPLIT')).toEqual([
      { kind: 'cgst', rate: '9', paise: 3813 },
      { kind: 'sgst', rate: '9', paise: 3814 },
    ]);
    expect(taxLines(500, 5, 'GST_SPLIT')[0]?.rate).toBe('2.5');
    expect(taxLines(7627, 18, 'SINGLE')).toEqual([{ kind: 'gst', rate: '18', paise: 7627 }]);
  });

  it('topUpFor rounds up to rupees and respects the minimum top-up', () => {
    expect(topUpFor(45050, 10000)).toBe(45100);
    expect(topUpFor(2000, 10000)).toBe(10000);
    expect(topUpFor(0, 10000)).toBe(10000);
  });

  it('snapRange keeps the thumbs on 5 % steps, apart and inside the track', () => {
    expect(snapRange({ start: 22, end: 81 }, 5, 100)).toEqual({ start: 20, end: 80 });
    expect(snapRange({ start: 60, end: 60 }, 5, 100)).toEqual({ start: 60, end: 65 });
    expect(snapRange({ start: 100, end: 100 }, 5, 100)).toEqual({ start: 95, end: 100 });
    expect(snapRange({ start: -10, end: 120 }, 5, 100)).toEqual({ start: 0, end: 100 });
  });
});

describe('tiles and stepper', () => {
  it('batteryAfter adds the gain, capped at full', () => {
    expect(batteryAfter(25, 44.6)).toBe(70);
    expect(batteryAfter(80, 40)).toBe(100);
    expect(batteryAfter(25, null)).toBeNull();
  });

  it('minutesFor uses the charger power and never shows zero', () => {
    expect(minutesFor(44.63, 60)).toBe(45);
    expect(minutesFor(0.1, 60)).toBe(1);
    expect(minutesFor(10, null)).toBeNull();
    expect(minutesFor(0, 60)).toBeNull();
  });

  it('stepAmount starts at the minimum and never steps under it', () => {
    expect(stepAmount('', 50, 100, 1)).toBe('100');
    expect(stepAmount('40', 50, 100, 1)).toBe('100');
    expect(stepAmount('100', 50, 100, 1)).toBe('150');
    expect(stepAmount('120', 50, 100, -1)).toBe('100');
    expect(stepAmount('100', 50, 100, -1)).toBe('100');
    expect(stepAmount('', 50, 100, -1)).toBe('');
  });

  it('belowMinimum ignores an empty total', () => {
    expect(belowMinimum(0, 10000)).toBe(false);
    expect(belowMinimum(5000, 10000)).toBe(true);
    expect(belowMinimum(10000, 10000)).toBe(false);
  });

  it('stepValue adds or takes a step without going under zero', () => {
    expect(stepValue('', 50, 1)).toBe('50');
    expect(stepValue('450.5', 50, 1)).toBe('500.5');
    expect(stepValue('2.5', 1, 1)).toBe('3.5');
    expect(stepValue('30', 50, -1)).toBe('');
  });
});

describe('toChargerSummary', () => {
  const REQ = { chargerId: '13', connectorId: '2' };

  it('maps the charger, the asked connector, the rate and GST', () => {
    expect(
      toChargerSummary(
        {
          chargerId: 'Kalpa_60KW_01',
          powerType: 'dc',
          capacity: '60',
          station: { name: 'Demo Charging Station' },
          tariff: [{ price: 18.99, gst: 18 }],
          connectors: [
            { connectorId: '1', portType: 'CCS2', status: 'Charging' },
            { connectorId: 2, portType: 'CCS2', status: 'Available' },
          ],
        },
        REQ,
      ),
    ).toEqual({
      chargerId: 'Kalpa_60KW_01',
      connectorId: '2',
      stationName: 'Demo Charging Station',
      powerType: 'DC',
      isDc: true,
      capacityKw: 60,
      portType: 'CCS2',
      connectorState: 'available',
      connectorLabel: 'Available',
      ratePaise: 1899,
      gstPercent: 18,
    });
  });

  it('falls back to the requested ids and safe zeros', () => {
    const summary = toChargerSummary({}, REQ);
    expect(summary).toMatchObject({
      chargerId: '13',
      connectorId: '2',
      stationName: '',
      isDc: false,
      capacityKw: null,
      ratePaise: 0,
      gstPercent: 0,
      connectorState: 'unknown',
    });
  });
});

describe('isMissingConnector / isChargerNotFound', () => {
  it('flags no charger, or a listed charger without the asked connector', () => {
    expect(isMissingConnector(null, '1')).toBe(true);
    expect(
      isMissingConnector({ connectors: [{ connectorId: 1 }, { connectorId: '2' }] }, '3'),
    ).toBe(true);
    expect(
      isMissingConnector({ connectors: [{ connectorId: 1 }, { connectorId: '2' }] }, '2'),
    ).toBe(false);
    // Connectors without ids keep the old fallback.
    expect(isMissingConnector({ connectors: [{ portType: 'CCS2' }] }, '2')).toBe(false);
    expect(isMissingConnector({}, '2')).toBe(false);
  });

  it('treats a 404 and the missing-connector error as not found, nothing else', () => {
    expect(isChargerNotFound(chargerNotFound())).toBe(true);
    expect(isChargerNotFound(apiError('Not found', 'http', 404))).toBe(true);
    expect(isChargerNotFound(apiError('Server error', 'http', 500))).toBe(false);
    expect(isChargerNotFound(apiError('Network Error', 'network'))).toBe(false);
    expect(isChargerNotFound(null)).toBe(false);
  });
});

describe('taxLines (the brand tax model)', () => {
  it('GST_SPLIT: CGST + SGST, the odd paisa to SGST so they add up', () => {
    expect(taxLines(5401, 18, 'GST_SPLIT')).toEqual([
      { kind: 'cgst', rate: '9', paise: 2700 },
      { kind: 'sgst', rate: '9', paise: 2701 },
    ]);
    expect(taxLines(3, 5, 'GST_SPLIT').reduce((sum, line) => sum + line.paise, 0)).toBe(3);
  });

  it('SINGLE: one GST line', () => {
    expect(taxLines(5400, 18, 'SINGLE')).toEqual([{ kind: 'gst', rate: '18', paise: 5400 }]);
  });

  it('0%: one GST (0%) line, never two empty halves', () => {
    expect(taxLines(0, 0, 'GST_SPLIT')).toEqual([{ kind: 'gst', rate: '0', paise: 0 }]);
  });

  it('no rate from the server: one Tax line with the whole amount', () => {
    expect(taxLines(5400, null, 'GST_SPLIT')).toEqual([{ kind: 'gst', rate: null, paise: 5400 }]);
  });
});
