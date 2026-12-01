import { act, fireEvent, screen } from '@testing-library/react-native';
import { Camera } from 'expo-camera';
import { router } from 'expo-router';
import { Linking } from 'react-native';

import { QrScannerScreen } from '@/features/charging';

import { renderWithApp } from '../helpers/render';

const mockFocus = { blur: () => {} };

jest.mock('@/core/log');
jest.mock('expo-status-bar', () => ({ setStatusBarStyle: jest.fn() }));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual('react');
  return {
    router: {
      push: jest.fn(),
      back: jest.fn(),
      replace: jest.fn(),
      canGoBack: jest.fn(() => true),
    },
    useFocusEffect: (effect: () => void | (() => void)) =>
      useEffect(() => {
        const cleanup = effect();
        mockFocus.blur = () => cleanup?.();
        return cleanup;
      }, [effect]),
    useNavigation: () => mockNavigation,
  };
});
const mockNavigation = { setOptions: jest.fn() };
jest.mock('expo-camera', () => {
  const { View } = jest.requireActual('react-native');
  return {
    Camera: { getCameraPermissionsAsync: jest.fn(), requestCameraPermissionsAsync: jest.fn() },
    CameraView: (props: object) => <View testID="qr-camera" {...props} />,
  };
});

const check = jest.mocked(Camera.getCameraPermissionsAsync);
const request = jest.mocked(Camera.requestCameraPermissionsAsync);
const perm = (granted: boolean, canAskAgain = true) =>
  ({ granted, canAskAgain, status: granted ? 'granted' : 'denied', expires: 'never' }) as Awaited<
    ReturnType<typeof Camera.getCameraPermissionsAsync>
  >;

const VALID = 'https://app.example.com/charger-details/13?connectorId=2';

const camera = () => screen.getByTestId('qr-camera');
const scan = async (data: string) => {
  const onScan = camera().props.onBarcodeScanned as ((r: { data: string }) => void) | undefined;
  await act(async () => onScan?.({ data }));
};

beforeEach(() => {
  jest.clearAllMocks();
  check.mockResolvedValue(perm(true));
});

describe('QR Scanner: camera permission', () => {
  it('asks first, and shows the camera once allowed', async () => {
    check.mockResolvedValue(perm(false));
    request.mockResolvedValue(perm(true));
    await renderWithApp(<QrScannerScreen />);

    expect(await screen.findByText('Scan QR Codes Instantly')).toBeTruthy();
    expect(screen.queryByTestId('qr-camera')).toBeNull();
    check.mockResolvedValue(perm(false)); // requestPermission checks again before asking
    await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Allow Camera' })));

    expect(request).toHaveBeenCalled();
    expect(await screen.findByTestId('qr-camera')).toBeTruthy();
  });

  it('blocked: Open Settings goes to the system settings, Not now goes back', async () => {
    check.mockResolvedValue(perm(false, false));
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    await renderWithApp(<QrScannerScreen />);

    expect(await screen.findByText('Enable Camera Access')).toBeTruthy();
    await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Open Settings' })));
    expect(openSettings).toHaveBeenCalled();
    expect(request).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Not now' }));
    expect(router.back).toHaveBeenCalled();
    openSettings.mockRestore();
  });
});

describe('QR Scanner: scanning', () => {
  it('a charger code opens Charging Summary once, even if read twice', async () => {
    await renderWithApp(<QrScannerScreen />);
    await screen.findByTestId('qr-camera');
    expect(screen.getByText('Align QR code within the frame')).toBeTruthy();

    const onScan = camera().props.onBarcodeScanned as (r: { data: string }) => void;
    await act(async () => {
      onScan({ data: VALID });
      onScan({ data: VALID });
    });

    expect(router.replace).toHaveBeenCalledTimes(1);
    expect(router.replace).toHaveBeenCalledWith({
      pathname: '/(app)/charging-summary',
      params: { chargerId: '13', connectorId: '2', from: 'scan' },
    });
  });

  it('another code shows the invalid card; Scan again resumes', async () => {
    await renderWithApp(<QrScannerScreen />);
    await screen.findByTestId('qr-camera');

    await scan('https://example.com/menu');
    expect(screen.getByText('Not a charger QR code')).toBeTruthy();
    expect(camera().props.onBarcodeScanned).toBeUndefined();
    expect(router.replace).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Scan again' }));
    expect(screen.queryByText('Not a charger QR code')).toBeNull();
    await scan(VALID);
    expect(router.replace).toHaveBeenCalledTimes(1);
  });

  it('the torch toggles, and turns off when the screen loses focus or closes', async () => {
    await renderWithApp(<QrScannerScreen />);
    await screen.findByTestId('qr-camera');
    expect(camera().props.enableTorch).toBe(false);

    await fireEvent.press(screen.getByRole('switch', { name: 'Turn on flashlight' }));
    expect(camera().props.enableTorch).toBe(true);

    await act(async () => mockFocus.blur());
    expect(camera().props.enableTorch).toBe(false);
    expect(camera().props.active).toBe(false);

    await fireEvent.press(screen.getByRole('switch', { name: 'Turn on flashlight' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    expect(camera().props.enableTorch).toBe(false);
    expect(router.back).toHaveBeenCalled();
  });
});
