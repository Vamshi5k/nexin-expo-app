import { toRunningSessions } from '@/features/charging/api/charging.api';
import { showResumeBar } from '@/features/charging/utils/resume';

describe('toRunningSessions (#37: array per BLUEPRINT, object per the old app)', () => {
  it('reads an array of sessions', () => {
    expect(toRunningSessions([{ sessionId: 'S-1' }, { sessionId: 2 }])).toEqual([
      { sessionId: 'S-1' },
      { sessionId: '2' },
    ]);
  });

  it('reads a single session object', () => {
    expect(toRunningSessions({ sessionId: 'S-1' })).toEqual([{ sessionId: 'S-1' }]);
  });

  it('drops empties, junk and duplicates', () => {
    expect(toRunningSessions(null)).toEqual([]);
    expect(toRunningSessions([])).toEqual([]);
    expect(toRunningSessions({})).toEqual([]);
    expect(
      toRunningSessions(['S-1', { sessionId: '' }, { sessionId: 'S-1' }, { sessionId: 'S-1' }]),
    ).toEqual([{ sessionId: 'S-1' }]);
  });
});

describe('showResumeBar', () => {
  it.each(['/home', '/stations', '/wallet', '/profile'])('rides on the tab bar on %s', path => {
    expect(showResumeBar(path, 'tabs')).toBe(true);
    expect(showResumeBar(path, 'screen')).toBe(false);
  });

  it.each([
    '/station/9',
    '/charging/history',
    '/favorites',
    '/notifications',
    '/vehicles',
    '/wallet/history',
    '/invoice/41',
  ])('floats on %s', path => {
    expect(showResumeBar(path, 'screen')).toBe(true);
    expect(showResumeBar(path, 'tabs')).toBe(false);
  });

  it.each([
    '/charging/S-77',
    '/scan',
    '/charging-summary',
    '/wallet/add',
    '/vehicles/add',
    '/vehicles/3/edit',
    '/profile/edit',
  ])('stays out of the way on %s', path => {
    expect(showResumeBar(path, 'screen')).toBe(false);
    expect(showResumeBar(path, 'tabs')).toBe(false);
  });
});
