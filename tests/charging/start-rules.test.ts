import { toStartedSessionId } from '@/features/charging/api/charging.api';
import type { Estimate } from '@/features/charging/types/charging.types';
import { clock, startBody } from '@/features/charging/utils/start';

const ESTIMATE: Estimate = {
  basePaise: 16949,
  taxPaise: 3051,
  totalPaise: 20000,
  kwh: 8.92529,
  batteryGain: 22,
  targetPercent: 80,
};
const BATTERY = { start: 25, end: 80 };

describe('startBody (the old app payload)', () => {
  it('sends rupees and kWh on the Amount and Energy tabs, no percentage', () => {
    expect(
      startBody({ connectorId: '1', mode: 'amount', estimate: ESTIMATE, battery: BATTERY }),
    ).toEqual({
      connectorId: 1,
      amount: 200,
      energy: 8.93,
    });
    expect(
      startBody({ connectorId: '2', mode: 'energy', estimate: ESTIMATE, battery: BATTERY }),
    ).toEqual({
      connectorId: 2,
      amount: 200,
      energy: 8.93,
    });
  });

  it('adds the target battery % on the Battery tab', () => {
    expect(
      startBody({ connectorId: '1', mode: 'battery', estimate: ESTIMATE, battery: BATTERY }),
    ).toEqual({ connectorId: 1, amount: 200, energy: 8.93, percentage: 80 });
  });

  it('keeps paise exact and leaves a non-numeric connector id as text', () => {
    const body = startBody({
      connectorId: 'A',
      mode: 'amount',
      estimate: { ...ESTIMATE, totalPaise: 42373 },
      battery: BATTERY,
    });
    expect(body).toMatchObject({ connectorId: 'A', amount: 423.73 });
  });
});

describe('clock', () => {
  it.each([
    [90, '1:30'],
    [65.2, '1:06'],
    [9, '0:09'],
    [0, '0:00'],
    [-3, '0:00'],
  ])('%s s -> %s', (seconds, text) => expect(clock(seconds)).toBe(text));
});

describe('toStartedSessionId', () => {
  it('takes data as the session id, and nothing else', () => {
    expect(toStartedSessionId('S-1')).toBe('S-1');
    expect(toStartedSessionId(42)).toBe('42');
    expect(toStartedSessionId('')).toBeNull();
    expect(toStartedSessionId({ sessionId: 'S-1' })).toBeNull();
    expect(toStartedSessionId(null)).toBeNull();
  });
});

describe('START_CHARGING_ENABLED', () => {
  it.each([
    ['development', true],
    ['staging', false],
    ['production', false],
  ])('%s -> %s', (appEnv, enabled) => {
    jest.isolateModules(() => {
      jest.doMock('@/core/config', () => ({ APP_ENV: appEnv }));
      const { START_CHARGING_ENABLED } = jest.requireActual<
        typeof import('@/features/charging/constants/charging.constants')
      >('@/features/charging/constants/charging.constants');
      expect(START_CHARGING_ENABLED).toBe(enabled);
    });
  });
});
