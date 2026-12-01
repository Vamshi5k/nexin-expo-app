import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { usePathname } from 'expo-router';

import { AppUpdatePrompt } from '@/features/app-update';
import { appUpdateApi, toAppUpdate } from '@/features/app-update/api/appUpdate.api';
import { toast } from '@/shared/utils/toast';

import { renderWithApp } from '../helpers/render';

jest.mock('@/core/log');
// The library's mock keeps sheet content mounted; record whether the sheet is up instead.
const mockSheet = { up: false };
jest.mock('@gorhom/bottom-sheet', () => {
  const mock = jest.requireActual('@gorhom/bottom-sheet/mock');
  class BottomSheetModal extends mock.BottomSheetModal {
    present() {
      mockSheet.up = true;
      super.present?.();
    }
    dismiss() {
      mockSheet.up = false;
      super.dismiss?.();
    }
  }
  return { ...mock, BottomSheetModal };
});
jest.mock('expo-router', () => ({
  usePathname: jest.fn(() => '/home'),
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
}));
jest.mock('@/features/app-update/api/appUpdate.api', () => ({
  ...jest.requireActual('@/features/app-update/api/appUpdate.api'),
  appUpdateApi: { check: jest.fn(), start: jest.fn() },
}));

const check = jest.mocked(appUpdateApi.check);
const start = jest.mocked(appUpdateApi.start);
const pathname = jest.mocked(usePathname);

beforeEach(() => {
  jest.clearAllMocks();
  mockSheet.up = false;
  pathname.mockReturnValue('/home');
});

describe('toAppUpdate', () => {
  it('iOS: the App Store version, never forced', () => {
    expect(toAppUpdate({ updateAvailable: true, storeVersion: '2.4.0' }, 'ios')).toEqual({
      available: true,
      version: '2.4.0',
      forced: false,
    });
  });

  it("Android: Play's build number isn't shown; priority 4+ is forced", () => {
    expect(
      toAppUpdate({ updateAvailable: true, storeVersion: '42', serverPriority: 4 }, 'android'),
    ).toEqual({ available: true, version: null, forced: true });
    expect(toAppUpdate({ updateAvailable: true, serverPriority: 2 }, 'android').forced).toBe(false);
  });

  it('nothing new is nothing to show', () => {
    expect(toAppUpdate({ updateAvailable: false, storeVersion: '2.4.0' }, 'ios').available).toBe(
      false,
    );
  });
});

describe('Update Available prompt', () => {
  it('offers the new version with Later and Update Now', async () => {
    check.mockResolvedValue({ available: true, version: '2.4.0', forced: false });
    start.mockResolvedValue(undefined);
    await renderWithApp(<AppUpdatePrompt />);

    await waitFor(() => expect(mockSheet.up).toBe(true));
    expect(screen.getByText('Update Available')).toBeTruthy();
    expect(screen.getByText('Version 2.4.0')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Update Now' }));
    expect(start).toHaveBeenCalledWith(false);
  });

  it('Later puts it away for this run', async () => {
    check.mockResolvedValue({ available: true, version: '2.4.0', forced: false });
    await renderWithApp(<AppUpdatePrompt />);

    await fireEvent.press(await screen.findByRole('button', { name: 'Later' }));
    await waitFor(() => expect(mockSheet.up).toBe(false));
  });

  it('a forced update has no Later', async () => {
    check.mockResolvedValue({ available: true, version: null, forced: true });
    start.mockResolvedValue(undefined);
    await renderWithApp(<AppUpdatePrompt />);

    expect(
      await screen.findByText(
        'This version is no longer supported. Please update to keep using the app.',
      ),
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Later' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Update Now' }));
    expect(start).toHaveBeenCalledWith(true);
  });

  it('waits while a charging session is on screen', async () => {
    pathname.mockReturnValue('/charging/S-77');
    check.mockResolvedValue({ available: true, version: '2.4.0', forced: false });
    await renderWithApp(<AppUpdatePrompt />);

    await waitFor(() => expect(check).toHaveBeenCalled());
    expect(mockSheet.up).toBe(false);

    pathname.mockReturnValue('/home');
    await screen.rerender(<AppUpdatePrompt />);
    await waitFor(() => expect(mockSheet.up).toBe(true));
  });

  it("says so when the store can't be opened", async () => {
    const error = jest.spyOn(toast, 'error').mockImplementation(() => '1');
    check.mockResolvedValue({ available: true, version: '2.4.0', forced: false });
    start.mockRejectedValue(new Error('Store unavailable'));
    await renderWithApp(<AppUpdatePrompt />);

    await fireEvent.press(await screen.findByRole('button', { name: 'Update Now' }));
    await waitFor(() => expect(error).toHaveBeenCalledWith('Unable to open the store'));
  });

  it('a failed check shows nothing', async () => {
    check.mockRejectedValue(new Error('not installed from Play'));
    await renderWithApp(<AppUpdatePrompt />);

    await waitFor(() => expect(check).toHaveBeenCalled());
    expect(mockSheet.up).toBe(false);
  });
});
