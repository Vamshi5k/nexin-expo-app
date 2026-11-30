import { StyleSheet, View } from 'react-native';

import { CameraView } from 'expo-camera';
import { Flashlight, FlashlightOff, X } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppGlass, AppPressable, AppText } from '@/shared/components';

import CameraPermission from '../components/CameraPermission';
import InvalidQrCard from '../components/InvalidQrCard';
import ScanFrame from '../components/ScanFrame';

import { useTheme } from '@/shared/theme';

import { SCANNER_COPY } from '../constants/charging.constants';
import { useCameraAccess } from '../hooks/useCameraAccess';
import { useQrScanner } from '../hooks/useQrScanner';

const QrScannerScreen = () => {
  const t = useTheme();
  const access = useCameraAccess();
  const scanner = useQrScanner();

  if (access.status !== 'granted') {
    return (
      <CameraPermission
        status={access.status}
        pending={access.pending}
        onAllow={access.allow}
        onNotNow={scanner.close}
      />
    );
  }

  const button = { width: t.layout.minTouch, height: t.layout.minTouch };
  const TorchIcon = scanner.torch ? FlashlightOff : Flashlight;

  return (
    <View style={[styles.fill, { backgroundColor: t.colors.neutral[950] }]}>
      <CameraView
        testID="qr-camera"
        style={StyleSheet.absoluteFill}
        facing="back"
        active={scanner.active}
        enableTorch={scanner.torch}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={scanner.scanning ? scanner.onScan : undefined}
      />

      <ScanFrame
        below={
          scanner.phase === 'scanning' ? (
            <AppText variant="callout" align="center" style={{ color: t.colors.neutral[50] }}>
              {SCANNER_COPY.hint}
            </AppText>
          ) : null
        }
      />

      <SafeAreaView edges={['top']} style={styles.top} pointerEvents="box-none">
        <View style={[styles.bar, { paddingHorizontal: t.space[4], gap: t.space[3] }]}>
          <AppPressable
            onPress={scanner.close}
            feedback="scale"
            accessibilityRole="button"
            accessibilityLabel={SCANNER_COPY.close}
          >
            <AppGlass radius={t.radius.pill} style={[styles.center, button]}>
              <X color={t.colors.textPrimary} size={t.icon.nav} strokeWidth={t.icon.stroke} />
            </AppGlass>
          </AppPressable>
          <AppText
            variant="headline"
            align="center"
            accessibilityRole="header"
            style={[styles.title, { color: t.colors.neutral[50] }]}
          >
            {SCANNER_COPY.title}
          </AppText>
          <AppPressable
            onPress={scanner.toggleTorch}
            feedback="scale"
            accessibilityRole="switch"
            accessibilityState={{ checked: scanner.torch }}
            accessibilityLabel={scanner.torch ? SCANNER_COPY.torchOff : SCANNER_COPY.torchOn}
          >
            {scanner.torch ? (
              <View
                style={[
                  styles.center,
                  button,
                  { borderRadius: t.radius.pill, backgroundColor: t.colors.accent },
                ]}
              >
                <TorchIcon
                  color={t.colors.onAccent}
                  size={t.icon.nav}
                  strokeWidth={t.icon.stroke}
                />
              </View>
            ) : (
              <AppGlass radius={t.radius.pill} style={[styles.center, button]}>
                <TorchIcon
                  color={t.colors.textPrimary}
                  size={t.icon.nav}
                  strokeWidth={t.icon.stroke}
                />
              </AppGlass>
            )}
          </AppPressable>
        </View>
      </SafeAreaView>

      {scanner.phase === 'invalid' ? (
        <SafeAreaView
          edges={['bottom']}
          style={[styles.bottom, { paddingHorizontal: t.space[4], paddingBottom: t.space[4] }]}
        >
          <InvalidQrCard onScanAgain={scanner.scanAgain} />
        </SafeAreaView>
      ) : null}
    </View>
  );
};

export default QrScannerScreen;

const styles = StyleSheet.create({
  fill: { flex: 1 },
  top: { position: 'absolute', top: 0, left: 0, right: 0 },
  bottom: { position: 'absolute', bottom: 0, left: 0, right: 0 },
  bar: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
});
