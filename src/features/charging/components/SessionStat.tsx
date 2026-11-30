import { View } from 'react-native';

import type { LucideIcon } from 'lucide-react-native';

import { AppText } from '@/shared/components';

import { useTheme } from '@/shared/theme';

type SessionStatProps = {
  icon: LucideIcon;
  label: string;
  value: string;
};

// A quiet tile: the hero ring and the amount carry the weight, these only inform.
const SessionStat = ({ icon: Icon, label, value }: SessionStatProps) => {
  const t = useTheme();

  return (
    <View
      accessible
      accessibilityLabel={`${label}, ${value}`}
      style={{
        flexBasis: '47%',
        flexGrow: 1,
        gap: t.space[2],
        padding: t.space[3],
        borderRadius: t.radius.control,
        borderWidth: t.layout.hairline,
        borderColor: t.colors.border,
        backgroundColor: t.colors.surfaceRaised,
      }}
    >
      <View
        style={{ flexDirection: 'row', alignItems: 'center', gap: t.space[1] + t.space[1] / 2 }}
      >
        <Icon color={t.colors.accentText} size={t.icon.meta} strokeWidth={t.icon.stroke} />
        <AppText variant="caption" tone="tertiary" numberOfLines={1}>
          {label}
        </AppText>
      </View>
      <AppText
        variant="subhead"
        tabular
        numberOfLines={1}
        style={{ fontFamily: t.type.headline.fontFamily }}
      >
        {value}
      </AppText>
    </View>
  );
};

export default SessionStat;
