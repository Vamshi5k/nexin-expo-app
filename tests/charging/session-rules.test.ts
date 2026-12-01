import { toActiveSession } from '@/features/charging/api/charging.api';
import { kv, KV_KEYS } from '@/core/storage';
import {
  batteryRange,
  elapsed,
  formatKwh,
  limitView,
  ringCenter,
  sessionDuration,
  shownBattery,
  spentPaise,
  toSessionState,
} from '@/features/charging/utils/session';
import {
  pruneSessionLimits,
  readSessionLimit,
  removeSessionLimit,
  saveSessionLimit,
  SESSION_LIMIT_TTL_MS,
} from '@/features/charging/utils/sessionLimit';

const DTO = {
  transaction: {
    id: 501,
    transactionId: 9001,
    chargerId: 'Kalpa_60KW_01',
    status: 2,
    startDate: '2026-11-30T08:00:00.000Z',
    updatedAt: '2026-11-30T08:42:10.000Z',
    totalWh: 4250,
    price: '95.23',
    calcPrice: '18.99',
    calcTaxPercent: 18,
    startSoc: 35,
    stopSoc: 0,
    targetKwh: 8.93,
    macId: 'aa:bb:cc:dd:ee:ff',
    vehicleId: null,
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
      endedAt: Date.parse('2026-11-30T08:42:10.000Z'),
      kwh: 4.25,
      ratePaise: 1899,
      taxPercent: 18,
      spentPaise: 9523,
      paidPaise: 9523,
      batteryPercent: 52,
      startSoc: 35,
      stopSoc: 0,
      powerKw: 24.6,
      evDemandKw: 61,
      targetKwh: 8.93,
      helpNumber: '+91 90000 00000',
      macId: 'aa:bb:cc:dd:ee:ff',
      vehicleId: null,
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
      endedAt: null,
      paidPaise: null,
      macId: null,
      vehicleId: null,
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

  it('elapsed time and kWh read well', () => {
    const start = Date.parse('2026-11-30T08:00:00.000Z');
    expect(elapsed(start, start + 3_723_000)).toBe('01:02:03');
    expect(elapsed(start, start - 5_000)).toBe('00:00:00');
    expect(elapsed(null, start)).toBe('00:00:00');
    expect(formatKwh(4.25)).toBe('4.250');
    expect(formatKwh(12.3456)).toBe('12.35');
  });
});

describe('limitView (the ring against the limit chosen on Charging Summary)', () => {
  const live = { spentPaise: 743, kwh: 4.2, batteryPercent: 60, targetKwh: null };

  it('amount: ₹ so far of the limit', () => {
    expect(limitView(live, { mode: 'amount', limit: 20000, connectorId: '1' })).toEqual({
      metric: 'amount',
      value: '₹7.43',
      caption: 'of ₹200',
      progress: 743 / 20000,
    });
  });

  it('energy: kWh of the limit', () => {
    expect(limitView(live, { mode: 'energy', limit: 10, connectorId: '1' })).toMatchObject({
      metric: 'energy',
      value: '4.200',
      caption: 'of 10.00 kWh',
      progress: expect.closeTo(0.42, 5),
    });
  });

  it('battery: % of the target, and the amount when the charger sends no battery', () => {
    expect(limitView(live, { mode: 'battery', limit: 80, connectorId: '1' })).toMatchObject({
      metric: 'battery',
      value: '60%',
      caption: 'of 80%',
      progress: 0.75,
    });
    expect(
      limitView(
        { ...live, batteryPercent: null },
        { mode: 'battery', limit: 80, connectorId: '1' },
      ),
    ).toMatchObject({ metric: 'none', caption: 'Amount so far', progress: 0 });
  });

  it("falls back to the session's targetKwh, else the amount with an empty ring", () => {
    expect(limitView({ ...live, targetKwh: 8 }, null)).toMatchObject({
      metric: 'energy',
      caption: 'of 8.000 kWh',
    });
    expect(limitView(live, null)).toEqual({
      metric: 'none',
      value: '₹7.43',
      caption: 'Amount so far',
      progress: 0,
    });
  });

  it('never goes past a full ring', () => {
    expect(
      limitView({ ...live, spentPaise: 30000 }, { mode: 'amount', limit: 20000, connectorId: '1' })
        .progress,
    ).toBe(1);
  });
});

describe('shownBattery (#39: 0 is ambiguous)', () => {
  it('hides missing and 0, shows real readings', () => {
    expect(shownBattery(null)).toBeNull();
    expect(shownBattery(0)).toBeNull();
    expect(shownBattery(1)).toBe(1);
    expect(shownBattery(60)).toBe(60);
  });
});

describe('saved session limits', () => {
  beforeEach(() => kv.remove(KV_KEYS.sessionLimits));

  it('saves, reads and forgets a limit per session', () => {
    saveSessionLimit('S-1', { mode: 'amount', limit: 20000, connectorId: '1' });
    expect(readSessionLimit('S-1')).toEqual({ mode: 'amount', limit: 20000, connectorId: '1' });
    expect(readSessionLimit('S-2')).toBeNull();

    removeSessionLimit('S-1');
    expect(readSessionLimit('S-1')).toBeNull();
  });

  it('drops entries older than 24 h on prune', () => {
    const now = Date.parse('2026-11-30T12:00:00.000Z');
    saveSessionLimit(
      'OLD',
      { mode: 'energy', limit: 10, connectorId: '1' },
      now - SESSION_LIMIT_TTL_MS - 1,
    );
    saveSessionLimit('NEW', { mode: 'energy', limit: 10, connectorId: '1' }, now - 60_000);

    pruneSessionLimits(now);
    expect(readSessionLimit('OLD')).toBeNull();
    expect(readSessionLimit('NEW')).not.toBeNull();
  });
});

describe('ringCenter (the charging percentage in the ring)', () => {
  const base = { spentPaise: 9600, kwh: 4.25, batteryPercent: 60, targetKwh: null };
  const amount = { mode: 'amount' as const, limit: 20000, connectorId: '1' };

  it('battery % when the charger sends it, against the target on a battery limit', () => {
    expect(ringCenter(base, amount)).toEqual({
      value: '60%',
      caption: 'Battery level',
      progress: 0.6,
    });
    expect(ringCenter(base, { mode: 'battery', limit: 80, connectorId: '1' })).toEqual({
      value: '60%',
      caption: 'of 80%',
      progress: 0.75,
    });
  });

  it('else progress toward an amount or kWh limit', () => {
    expect(ringCenter({ ...base, batteryPercent: null }, amount)).toEqual({
      value: '48%',
      caption: 'of ₹200',
      progress: 0.48,
    });
    expect(ringCenter({ ...base, batteryPercent: 0, targetKwh: 8.5 }, null)).toMatchObject({
      value: '50%',
      caption: 'of 8.500 kWh',
    });
  });

  it('else the kWh delivered with an empty ring', () => {
    expect(ringCenter({ ...base, batteryPercent: null }, null)).toEqual({
      value: '4.250',
      caption: 'Energy delivered',
      progress: 0,
    });
  });
});

describe('sessionDuration', () => {
  const at = (s: number) => 1_000_000 + s * 1000;

  it('shows hours and minutes, minutes and seconds, or seconds', () => {
    expect(sessionDuration(at(0), at(3900))).toBe('1h 5m');
    expect(sessionDuration(at(0), at(260))).toBe('4m 20s');
    expect(sessionDuration(at(0), at(45))).toBe('45s');
  });

  it('is unknown without both times or when they are the wrong way round', () => {
    expect(sessionDuration(null, at(10))).toBeNull();
    expect(sessionDuration(at(10), null)).toBeNull();
    expect(sessionDuration(at(10), at(0))).toBeNull();
  });
});

describe('batteryRange', () => {
  it('start → stop SoC, falling back to the last reading', () => {
    expect(batteryRange({ startSoc: 35, stopSoc: 80, batteryPercent: 78 })).toEqual({
      start: 35,
      end: 80,
    });
    expect(batteryRange({ startSoc: 35, stopSoc: 0, batteryPercent: 78 })).toEqual({
      start: 35,
      end: 78,
    });
  });

  it('hides it when a reading is missing or 0 (#39)', () => {
    expect(batteryRange({ startSoc: 0, stopSoc: 80, batteryPercent: null })).toBeNull();
    expect(batteryRange({ startSoc: 35, stopSoc: null, batteryPercent: null })).toBeNull();
  });
});
