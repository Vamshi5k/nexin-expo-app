import { useEffect } from 'react';

import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import type MapView from 'react-native-maps';

import { usePermissionBlocked } from '@/core/permissions';
import { MapScreen, useStationFilters } from '@/features/stations';
import { stationsApi } from '@/features/stations/api/stations.api';
import { useMapScreen } from '@/features/stations/hooks/useMapScreen';
import { toast } from '@/shared/utils/toast';

import { renderWithApp } from '../helpers/render';

// Lets a test switch back to the tab, which stays mounted.
const mockFocus = new Set<() => void | (() => void)>();
const refocus = () => act(async () => mockFocus.forEach(effect => effect()));

jest.mock('@/core/log');
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), navigate: jest.fn(), back: jest.fn(), replace: jest.fn() },
  useFocusEffect: (effect: () => void | (() => void)) =>
    jest.requireActual('react').useEffect(() => {
      mockFocus.add(effect);
      const blur = effect();
      return () => {
        mockFocus.delete(effect);
        blur?.();
      };
    }, [effect]),
}));
jest.mock('@gorhom/bottom-sheet', () => ({
  __esModule: true,
  ...jest.requireActual('@gorhom/bottom-sheet/mock'),
}));
jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  getForegroundPermissionsAsync: jest.fn(async () => ({ granted: false, canAskAgain: true })),
  requestForegroundPermissionsAsync: jest.fn(async () => ({ granted: false, canAskAgain: false })),
  getLastKnownPositionAsync: jest.fn(async () => null),
  getCurrentPositionAsync: jest.fn(),
}));

const pin = (id: string, name: string, latitude: number, longitude: number) => ({
  id,
  name,
  latitude,
  longitude,
  status: 'available' as const,
});

const nearby = (id: string, name: string, latitude: number, longitude: number) => ({
  id,
  name,
  address: 'MG Road, Hyderabad',
  latitude,
  longitude,
  distanceKm: 1.2,
  availableConnectors: 2,
  totalConnectors: 4,
  connectorTypes: ['CCS2'],
  maxPowerKw: 60,
  pricePerKwhPaise: 1800,
  status: 'available' as const,
});

jest.mock('@/features/stations/api/stations.api', () => ({
  ...jest.requireActual('@/features/stations/api/stations.api'),
  stationsApi: {
    getLocations: jest.fn(),
    getNearby: jest.fn(),
    getFavouriteIds: jest.fn(async () => []),
    setFavourite: jest.fn(async () => undefined),
    getDetails: jest.fn(() => new Promise(() => undefined)),
  },
}));

const getLocations = jest.mocked(stationsApi.getLocations);
const getNearby = jest.mocked(stationsApi.getNearby);

// Far enough apart that none of them cluster at the brand's default zoom.
const PINS = [
  pin('1', 'Hub One', 17.42, 78.37),
  pin('2', 'Hub Two', 17.44, 78.39),
  pin('3', 'Far Hub', 17.4, 78.355),
];
const NEARBY = [nearby('1', 'Hub One', 17.42, 78.37), nearby('2', 'Hub Two', 17.44, 78.39)];

describe('MapScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useStationFilters.getState().clear();
    getLocations.mockResolvedValue(PINS);
    getNearby.mockResolvedValue(NEARBY);
  });

  it('the sheet chips narrow the list to free, AC or DC stations', async () => {
    getNearby.mockResolvedValue([
      NEARBY[0],
      { ...NEARBY[1], availableConnectors: 0, connectorTypes: ['Type 2'] },
    ]);
    await renderWithApp(<MapScreen />);
    await screen.findByLabelText('Hub One, Available');

    expect(screen.getByText('2 charging stations near you')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'AC' }));
    expect(screen.getByText('1 charging station near you')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Directions to Hub One' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Directions to Hub Two' })).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Available' }));
    expect(screen.getByText('No stations match these filters')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Show all' }));
    expect(screen.getByRole('button', { name: 'Directions to Hub One' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Directions to Hub Two' })).toBeTruthy();
  });

  it('shows pins and the nearby sheet without asking for location', async () => {
    await renderWithApp(<MapScreen />);

    expect(await screen.findByLabelText('Hub One, Available')).toBeTruthy();
    expect(screen.getByLabelText('Far Hub, Available')).toBeTruthy();
    expect(screen.getByText('2 charging stations near you')).toBeTruthy();
    expect(screen.getByLabelText('Hub Two, 2/4 Free')).toBeTruthy();

    await fireEvent.press(screen.getByRole('link', { name: 'View all stations' }));
    expect(router.navigate).toHaveBeenCalledWith('/(app)/(tabs)/stations');
    expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
    expect(getLocations).toHaveBeenCalledWith({
      minPowerKw: null,
      access: 'any',
      connectorTypes: [],
    });
  });

  it('location first: waits for the fix, then opens on the user and loads nearby once', async () => {
    jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValueOnce({
      granted: true,
      canAskAgain: true,
    } as Awaited<ReturnType<typeof Location.getForegroundPermissionsAsync>>);
    let fix: (value: unknown) => void = () => undefined;
    jest
      .mocked(Location.getLastKnownPositionAsync)
      .mockImplementationOnce(() => new Promise(resolve => (fix = resolve)) as never);
    await renderWithApp(<MapScreen />);

    expect(await screen.findByLabelText('Finding your location')).toBeTruthy();
    expect(screen.queryByTestId('station-map')).toBeNull();
    expect(getNearby).not.toHaveBeenCalled();
    expect(screen.getByText('Finding stations around you')).toBeTruthy();

    await act(async () => fix({ coords: { latitude: 12.97, longitude: 77.59 } }));

    expect(await screen.findByTestId('station-map')).toBeTruthy();
    expect(screen.getByTestId('station-map').props.initialRegion).toMatchObject({
      latitude: 12.97,
      longitude: 77.59,
    });
    expect(screen.getByTestId('station-map').props.minZoomLevel).toBeGreaterThan(10);
    expect(getNearby).toHaveBeenCalledTimes(1);
    expect(getNearby).toHaveBeenCalledWith(
      { latitude: 12.97, longitude: 77.59 },
      expect.anything(),
      expect.anything(),
    );
  });

  it('no fix in time: opens on the brand region instead of waiting forever', async () => {
    jest.useFakeTimers();
    try {
      jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValueOnce({
        granted: true,
        canAskAgain: true,
      } as Awaited<ReturnType<typeof Location.getForegroundPermissionsAsync>>);
      jest
        .mocked(Location.getLastKnownPositionAsync)
        .mockImplementationOnce(() => new Promise(() => undefined) as never);
      await renderWithApp(<MapScreen />);
      expect(screen.getByLabelText('Finding your location')).toBeTruthy();

      await act(async () => {
        jest.advanceTimersByTime(4000);
      });
      expect(await screen.findByTestId('station-map')).toBeTruthy();
      expect(getNearby).toHaveBeenCalledTimes(1);
    } finally {
      jest.useRealTimers();
    }
  });

  it('switching back to the map reloads it, keeping the stations on screen meanwhile', async () => {
    await renderWithApp(<MapScreen />);
    await screen.findByLabelText('Hub One, 2/4 Free');
    expect(getLocations).toHaveBeenCalledTimes(1);
    expect(getNearby).toHaveBeenCalledTimes(1);

    let answer: (value: typeof NEARBY) => void = () => undefined;
    getNearby.mockImplementationOnce(() => new Promise(resolve => (answer = resolve)));
    await refocus();
    expect(getLocations).toHaveBeenCalledTimes(2);
    expect(getNearby).toHaveBeenCalledTimes(2);
    expect(screen.getByLabelText('Hub One, 2/4 Free')).toBeTruthy();

    await act(async () => answer([{ ...NEARBY[0]!, availableConnectors: 1 }, NEARBY[1]!]));
    expect(screen.getByLabelText('Hub One, 1/4 Free')).toBeTruthy();
  });

  it('the search pill opens the Stations tab with the search field focused', async () => {
    await renderWithApp(<MapScreen />);
    await screen.findByLabelText('Hub One, Available');

    await fireEvent.press(screen.getByLabelText('Search stations'));
    expect(router.navigate).toHaveBeenCalledWith({
      pathname: '/(app)/(tabs)/stations',
      params: { focus: '1' },
    });
  });

  it('a pin outside the nearby list shows its own card; that card opens the station', async () => {
    await renderWithApp(<MapScreen />);
    await screen.findByLabelText('Hub One, Available');

    await fireEvent.press(screen.getByLabelText('Far Hub, Available'));
    const peek = screen.getByLabelText('Far Hub, Available. View details');

    await fireEvent.press(peek);
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/(app)/station/[stationId]',
      params: { stationId: '3' },
    });
  });

  it('a pin in the nearby list floats its card above the sheet; the card opens the station', async () => {
    await renderWithApp(<MapScreen />);
    await screen.findByLabelText('Hub One, Available');

    await fireEvent.press(screen.getByLabelText('Hub Two, Available'));
    expect(screen.queryByText('View details')).toBeNull();
    expect(router.push).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByLabelText('Hub Two, 2 Available'));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/(app)/station/[stationId]',
      params: { stationId: '2' },
    });
  });

  it('a station in the sheet opens its details', async () => {
    await renderWithApp(<MapScreen />);
    await screen.findByLabelText('Hub One, Available');

    await fireEvent.press(screen.getByLabelText('Hub One, 2/4 Free'));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/(app)/station/[stationId]',
      params: { stationId: '1' },
    });
  });

  it('a failed load shows a toast and Retry loads again', async () => {
    getLocations.mockRejectedValueOnce(new Error('down'));
    await renderWithApp(<MapScreen />);

    const retry = await screen.findByRole('button', { name: 'Retry' });
    expect(toast.error).toHaveBeenCalledWith("Couldn't load charging stations. Please try again.");

    await fireEvent.press(retry);
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull());
    expect(getLocations).toHaveBeenCalledTimes(2);
  });

  it('my-location asks only on tap, and a denial explains how to turn it on', async () => {
    await renderWithApp(<MapScreen />);
    await screen.findByLabelText('Hub One, Available');

    await fireEvent.press(screen.getByRole('button', { name: 'Go to my location' }));

    expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(usePermissionBlocked.getState().kind).toBe('location'));
    await act(async () => usePermissionBlocked.getState().close(false));
    expect(screen.getByRole('button', { name: 'Go to my location' })).not.toBeDisabled();
  });

  it('my-location moves the map once, even for the first fix', async () => {
    const permission = { granted: true, canAskAgain: true } as Awaited<
      ReturnType<typeof Location.requestForegroundPermissionsAsync>
    >;
    jest.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValueOnce(permission);
    jest.mocked(Location.getCurrentPositionAsync).mockResolvedValueOnce({
      coords: { latitude: 12.97, longitude: 77.59 },
    } as Awaited<ReturnType<typeof Location.getCurrentPositionAsync>>);

    const animateToRegion = jest.fn();
    let map: ReturnType<typeof useMapScreen> | undefined;
    const Probe = () => {
      const current = useMapScreen();
      useEffect(() => {
        current.mapRef.current = { animateToRegion } as unknown as MapView;
        map = current;
      });
      return null;
    };
    await renderWithApp(<Probe />);
    await waitFor(() => expect(map?.located).toBe(true));
    await act(async () => map?.onMapReady());

    await act(async () => map?.onLocate());
    expect(animateToRegion).toHaveBeenCalledTimes(1);
  });

  it('applied filters reload the map and show a count on the filter button', async () => {
    await renderWithApp(<MapScreen />);
    await screen.findByLabelText('Hub One, Available');

    await act(async () =>
      useStationFilters.getState().apply({ minPowerKw: 50, access: 'public', connectorTypes: [] }),
    );

    await waitFor(() =>
      expect(getLocations).toHaveBeenLastCalledWith({
        minPowerKw: 50,
        access: 'public',
        connectorTypes: [],
      }),
    );
    expect(screen.getByRole('button', { name: 'Filters, 2 active' })).toBeTruthy();
  });

  it('no stations nearby with filters on offers to clear them', async () => {
    useStationFilters.getState().apply({ minPowerKw: 120, access: 'any', connectorTypes: [] });
    getNearby.mockResolvedValue([]);
    await renderWithApp(<MapScreen />);

    await fireEvent.press(await screen.findByRole('button', { name: 'Clear filters' }));
    expect(useStationFilters.getState().filters.minPowerKw).toBeNull();
  });
});
