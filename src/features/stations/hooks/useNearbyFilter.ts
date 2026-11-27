import { useState } from 'react';

import type { NearbyStation } from '../types/stations.types';
import { matchesNearby, NO_NEARBY_FILTER, type NearbyFilter } from '../utils/nearby';

// The sheet's quick chips filter the loaded list only; the Filters sheet still drives the pins.
export const useNearbyFilter = (stations: NearbyStation[]) => {
  const [filter, setFilter] = useState<NearbyFilter>(NO_NEARBY_FILTER);

  return {
    filter,
    active: filter.available || filter.ac || filter.dc,
    shown: stations.filter(station => matchesNearby(station, filter)),
    toggle: (key: keyof NearbyFilter) =>
      setFilter(current => ({ ...current, [key]: !current[key] })),
    clear: () => setFilter(NO_NEARBY_FILTER),
  };
};
