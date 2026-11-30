import { toActiveSession } from '@/features/charging/api/charging.api';
import {
  elapsed,
  formatKwh,
  ringProgress,
  spentPaise,
  toSessionState,
} from '@/features/charging/utils/session';

const DTO = {
  transaction: {
    id: 501,
    transactionId: 9001,
    chargerId: 'Kalpa_60KW_01',
    status: 2,
    startDate: '2026-11-30T08:00:00.000Z',
    totalWh: 4250,
    calcPrice: '18.99',
    calcTaxPercent: 18,
    startSoc: 35,
    stopSoc: 0,
    targetKwh: 8.93,
    charger: {
      powerType: 'dc',
      chargerId: 'Kalpa_60KW_01',
      station: { name: 'Demo Charging Station', helpNumber: '+91 90000 00000' },
    },
  },
  connectorDetails: [{ portType: 'CCS2' }],
  latestTransactionDetail: { batteryPercentage: 52, powerOffered: '24.6', currentImportEv: 61 },
};

describe('toActiveSession', () => {
  it('maps the running session as BLUEPRINT C3 lists it', () => {
    expect(toActiveSession(DTO, 'S-77')).toEqual({
      sessionId: 'S-77',
      id: '501',
      transactionId: '9001',
      chargerId: 'Kalpa_60KW_01',
      chargerName: 'Kalpa_60KW_01',
      stationName: 'Demo Charging Station',
      powerType: 'DC',
      isDc: true,
      portType: 'CCS2',
      state: 'active',
      startedAt: Date.parse('2026-11-30T08:00:00.000Z'),
      kwh: 4.25,
      ratePaise: 1899,
      taxPercent: 18,
      spentPaise: 9523,
      batteryPercent: 52,
      startSoc: 35,
      powerKw: 24.6,
      targetKwh: 8.93,
      helpNumber: '+91 90000 00000',
    });
  });

  it('never crashes on an empty session and invents nothing', () => {
    expect(toActiveSession({}, 'S-1')).toMatchObject({
      sessionId: 'S-1',
      state: 'unknown',
      startedAt: null,
      kwh: 0,
      spentPaise: 0,
      batteryPercent: null,
      powerKw: null,
      targetKwh: null,
    });
  });

  it('falls back to a stop SOC for the battery once the live reading is gone', () => {
    const done = toActiveSession(
      { ...DTO, transaction: { ...DTO.transaction, stopSoc: 80 }, latestTransactionDetail: null },
      'S-77',
    );
    expect(done.batteryPercent).toBe(80);
  });
});

describe('session rules', () => {
  it('status codes come from the protocol constants (#27)', () => {
    expect(toSessionState(1)).toBe('completed');
    expect(toSessionState(0)).toBe('active');
    expect(toSessionState(2)).toBe('active');
    expect(toSessionState(5)).toBe('failed');
    expect(toSessionState(null)).toBe('unknown');
  });

  it('amount so far: kWh x rate plus GST, in whole paise', () => {
    expect(spentPaise(4.25, 1899, 18)).toBe(9523);
    expect(spentPaise(0, 1899, 18)).toBe(0);
    expect(spentPaise(1, 1000, 0)).toBe(1000);
  });

  it('the ring follows battery %, else kWh against the target, else nothing', () => {
    expect(ringProgress({ batteryPercent: 52, kwh: 4, targetKwh: 10 })).toBe(0.52);
    expect(ringProgress({ batteryPercent: null, kwh: 4, targetKwh: 10 })).toBe(0.4);
    expect(ringProgress({ batteryPercent: null, kwh: 12, targetKwh: 10 })).toBe(1);
    expect(ringProgress({ batteryPercent: null, kwh: 4, targetKwh: null })).toBeNull();
  });

  it('elapsed time and kWh read well', () => {
    const start = Date.parse('2026-11-30T08:00:00.000Z');
    expect(elapsed(start, start + 3_723_000)).toBe('01:02:03');
    expect(elapsed(start, start - 5_000)).toBe('00:00:00');
    expect(elapsed(null, start)).toBe('00:00:00');
    expect(formatKwh(4.25)).toBe('4.250');
    expect(formatKwh(12.3456)).toBe('12.35');
  });
});
