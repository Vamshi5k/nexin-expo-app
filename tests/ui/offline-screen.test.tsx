import { act, fireEvent, render, screen } from '@testing-library/react-native';
import NetInfo, { useNetInfo } from '@react-native-community/netinfo';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { isOffline, OFFLINE_GRACE_MS, OFFLINE_POLL_MS } from '@/core/network';
import { AppOfflineScreen } from '@/shared/components';
import { ThemeProvider } from '@/shared/theme';

const useNetInfoMock = jest.mocked(useNetInfo);
const refresh = jest.mocked(NetInfo.refresh);

type Net = { isConnected: boolean | null; isInternetReachable: boolean | null };
const ONLINE: Net = { isConnected: true, isInternetReachable: true };
const NO_SIGNAL: Net = { isConnected: false, isInternetReachable: false };
const WIFI_NO_INTERNET: Net = { isConnected: true, isInternetReachable: false };

const setNet = (net: Net) => useNetInfoMock.mockReturnValue(net as ReturnType<typeof useNetInfo>);

const open = () =>
  render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}
    >
      <ThemeProvider>
        <AppOfflineScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  setNet(ONLINE);
  refresh.mockResolvedValue(ONLINE as Awaited<ReturnType<typeof NetInfo.refresh>>);
});

afterEach(() => jest.useRealTimers());

describe('isOffline', () => {
  it('no network, or a network with no internet behind it', () => {
    expect(isOffline(NO_SIGNAL)).toBe(true);
    expect(isOffline(WIFI_NO_INTERNET)).toBe(true);
    expect(isOffline(ONLINE)).toBe(false);
  });

  it('"not checked yet" is not offline', () => {
    expect(isOffline({ isConnected: null, isInternetReachable: null })).toBe(false);
    expect(isOffline({ isConnected: true, isInternetReachable: null })).toBe(false);
  });
});

describe('No Connection screen', () => {
  it('waits out a short drop before covering the app', async () => {
    setNet(NO_SIGNAL);
    await open();

    await act(async () => jest.advanceTimersByTime(OFFLINE_GRACE_MS - 500));
    expect(screen.queryByText('No Connection')).toBeNull();

    await act(async () => jest.advanceTimersByTime(500));
    expect(screen.getByText('No Connection')).toBeTruthy();
    expect(
      screen.getByText("You're offline. Check your Wi-Fi or mobile data and try again."),
    ).toBeTruthy();
  });

  it('shows for Wi-Fi without internet too', async () => {
    setNet(WIFI_NO_INTERNET);
    await open();

    await act(async () => jest.advanceTimersByTime(OFFLINE_GRACE_MS));
    expect(screen.getByText('No Connection')).toBeTruthy();
  });

  it('Try Again says so when still offline', async () => {
    setNet(NO_SIGNAL);
    refresh.mockResolvedValue(NO_SIGNAL as Awaited<ReturnType<typeof NetInfo.refresh>>);
    await open();
    await act(async () => jest.advanceTimersByTime(OFFLINE_GRACE_MS));

    await fireEvent.press(screen.getByRole('button', { name: 'Try Again' }));
    expect(await screen.findByText('Still offline — check your settings')).toBeTruthy();
  });

  it('checks again every few seconds while offline', async () => {
    setNet(NO_SIGNAL);
    await open();
    await act(async () => jest.advanceTimersByTime(OFFLINE_GRACE_MS));
    refresh.mockClear();

    await act(async () => jest.advanceTimersByTime(OFFLINE_POLL_MS * 2));
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it('leaves on its own when the connection is back', async () => {
    setNet(NO_SIGNAL);
    const view = await open();
    await act(async () => jest.advanceTimersByTime(OFFLINE_GRACE_MS));
    expect(screen.getByText('No Connection')).toBeTruthy();

    setNet(ONLINE);
    await view.rerender(
      <SafeAreaProvider>
        <ThemeProvider>
          <AppOfflineScreen />
        </ThemeProvider>
      </SafeAreaProvider>,
    );
    await act(async () => jest.advanceTimersByTime(1000));
    expect(screen.queryByText('No Connection')).toBeNull();
  });
});
