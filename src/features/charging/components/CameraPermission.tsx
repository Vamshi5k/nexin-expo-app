import { Platform, StyleSheet, View } from 'react-native';

import { Camera, CameraOff } from 'lucide-react-native';

import { AppBackButton, AppButton, AppScreen, AppText } from '@/shared/components';

import { useClientConfig } from '@/features/client-config';

import { useTheme } from '@/shared/theme';

import type { PermissionResult } from '@/core/permissions';

import { CHARGING_HREF, SCANNER_COPY } from '../constants/charging.constants';

type CameraPermissionProps = {
  status: PermissionResult | null;
  pending: boolean;
  onAllow: () => void;
  onNotNow: () => void;
};

const CameraPermission = ({ status, pending, onAllow, onNotNow }: CameraPermissionProps) => {
  const t = useTheme();
  const app = useClientConfig().brandName;
  const blocked = status === 'blocked';
  const Icon = blocked ? CameraOff : Camera;

  return (
    <AppScreen
      header={<AppBackButton onPress={onNotNow} fallbackHref={CHARGING_HREF.map} />}
      footer={
        status ? (
          <View style={{ gap: t.space[2] }}>
            <AppButton
              label={blocked ? SCANNER_COPY.openSettings : SCANNER_COPY.allow}
              onPress={onAllow}
              loading={pending}
              fullWidth
            />
            <AppButton label={SCANNER_COPY.notNow} variant="ghost" onPress={onNotNow} fullWidth />
          </View>
        ) : null
      }
    >
      {status ? (
        <View style={[styles.center, { gap: t.space[3] }]}>
          <View
            style={[
              styles.icon,
              { borderRadius: t.radius.pill, backgroundColor: t.colors.accentSoft },
            ]}
          >
            <Icon color={t.colors.accentText} size={34} strokeWidth={t.icon.stroke} />
          </View>
          <AppText variant="subhead" tone="accent" align="center">
            {blocked ? SCANNER_COPY.blockedLabel : SCANNER_COPY.askLabel}
          </AppText>
          <AppText variant="title2" align="center" accessibilityRole="header">
            {blocked ? SCANNER_COPY.blockedTitle : SCANNER_COPY.askTitle}
          </AppText>
          <AppText variant="callout" tone="secondary" align="center">
            {blocked ? SCANNER_COPY.blockedBody(app) : SCANNER_COPY.askBody(app)}
          </AppText>
          {blocked && Platform.OS === 'ios' ? (
            <AppText variant="caption" tone="tertiary" align="center">
              {SCANNER_COPY.settingsPath(app)}
            </AppText>
          ) : null}
        </View>
      ) : null}
    </AppScreen>
  );
};

export default CameraPermission;

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  icon: { width: 80, height: 80, alignItems: 'center', justifyContent: 'center' },
});
