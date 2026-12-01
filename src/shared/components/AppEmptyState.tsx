import type { ReactNode } from 'react';
import { View } from 'react-native';

import type { LucideIcon } from 'lucide-react-native';

import AppPressable from './AppPressable';
import AppText from './AppText';

import { useTheme } from '@/shared/theme';

export type AppEmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description?: string;
  actionLabel?: string;
  // Shown before the label in the dark action pill.
  actionIcon?: LucideIcon;
  onAction?: () => void;
  // A custom action (e.g. a compact pill) in place of the default button.
  action?: ReactNode;
};

const AppEmptyState = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionIcon: ActionIcon,
  onAction,
  action,
}: AppEmptyStateProps) => {
  const t = useTheme();

  return (
    <View
      style={{
        alignItems: 'center',
        paddingVertical: t.space[8],
        paddingHorizontal: t.space[4],
        gap: t.space[3],
      }}
    >
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: t.radius.pill,
          backgroundColor: t.colors.accentSoft,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: t.space[1],
        }}
      >
        <Icon color={t.colors.accentText} size={28} strokeWidth={1.75} />
      </View>
      <AppText variant="headline" align="center" numberOfLines={1}>
        {title}
      </AppText>
      {description ? (
        <AppText variant="callout" tone="secondary" align="center">
          {description}
        </AppText>
      ) : null}
      {action ? <View style={{ marginTop: t.space[1] }}>{action}</View> : null}
      {!action && actionLabel && onAction ? (
        <AppPressable
          onPress={onAction}
          feedback="opacity"
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: t.space[1] + t.space[1] / 2,
            height: t.space[8] + t.space[1],
            paddingHorizontal: t.space[4],
            marginTop: t.space[1],
            borderRadius: t.radius.pill,
            backgroundColor: t.colors.textPrimary,
          }}
        >
          {ActionIcon ? (
            <ActionIcon color={t.colors.surface} size={16} strokeWidth={t.icon.stroke} />
          ) : null}
          <AppText
            variant="subhead"
            style={{ color: t.colors.surface, fontFamily: t.type.headline.fontFamily }}
          >
            {actionLabel}
          </AppText>
        </AppPressable>
      ) : null}
    </View>
  );
};

export default AppEmptyState;
