import type { NearbyStation } from '@/features/stations/types/stations.types';
import { initial, isDc, matchesNearby, NO_NEARBY_FILTER } from '@/features/stations/utils/nearby';

const station = (over: Partial<NearbyStation>): NearbyStation => ({
  id: '1',
  name: 'Hub',
  address: '',
  latitude: 0,
  longitude: 0,
  distanceKm: 1,
  availableConnectors: 1,
  totalConnectors: 2,
  connectorTypes: ['CCS2'],
  maxPowerKw: 60,
  pricePerKwhPaise: 1800,
  status: 'available',
  ...over,
});

describe('nearby chips', () => {
  it('tells DC plugs from AC ones, whatever the spelling', () => {
    expect(isDc('ccs-2')).toBe(true);
    expect(isDc('CHAdeMO')).toBe(true);
    expect(isDc('Type 2')).toBe(false);
    expect(isDc('15A socket')).toBe(false);
  });

  it('AC, DC, both, and Available on top', () => {
    const dc = station({ connectorTypes: ['CCS2'] });
    const ac = station({ connectorTypes: ['Type 2'], availableConnectors: 0 });
    const both = station({ connectorTypes: ['CCS2', 'Type 2'] });

    expect(matchesNearby(dc, NO_NEARBY_FILTER)).toBe(true);
    expect(matchesNearby(dc, { ...NO_NEARBY_FILTER, ac: true })).toBe(false);
    expect(matchesNearby(both, { ...NO_NEARBY_FILTER, ac: true })).toBe(true);
    expect(matchesNearby(ac, { ...NO_NEARBY_FILTER, ac: true, dc: true })).toBe(true);
    expect(matchesNearby(ac, { available: true, ac: true, dc: false })).toBe(false);
  });
});

it('the logo placeholder is the first letter or digit', () => {
  expect(initial('Demo Charging Station')).toBe('D');
  expect(initial('  (4e8a75) Laxmi')).toBe('4');
  expect(initial('')).toBe('');
});
