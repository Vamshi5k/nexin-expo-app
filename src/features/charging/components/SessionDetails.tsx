import { StyleSheet, View } from 'react-native';

import type { LucideIcon } from 'lucide-react-native';

import { AppText } from '@/shared/components';

import { useTheme } from '@/shared/theme';

export type SessionDetail = { icon: LucideIcon; label: string; value: string };

type SessionDetailsProps = {
  rows: SessionDetail[];
};

// A compact list: icon, label, value on the right, hairlines between rows.
const SessionDetails = ({ rows }: SessionDetailsProps) => {
  const t = useTheme();
  if (!rows.length) return null;

  return (
    <View
      style={{
        paddingHorizontal: t.space[4],
        borderRadius: t.radius.card,
        borderWidth: t.layout.hairline,
        borderColor: t.colors.border,
        backgroundColor: t.colors.surfaceRaised,
      }}
    >
      {rows.map(({ icon: Icon, label, value }, index) => (
        <View
          key={label}
          accessible
          accessibilityLabel={`${label}, ${value}`}
          style={[
            styles.row,
            {
              gap: t.space[3],
              minHeight: t.layout.minTouch,
              paddingVertical: t.space[2],
              borderTopWidth: index ? t.layout.hairline : 0,
              borderTopColor: t.colors.border,
            },
          ]}
        >
          <Icon color={t.colors.textTertiary} size={t.icon.control} strokeWidth={t.icon.stroke} />
          <AppText variant="subhead" tone="secondary" style={styles.grow} numberOfLines={1}>
            {label}
          </AppText>
          <AppText
            variant="subhead"
            tabular
            numberOfLines={1}
            style={{ fontFamily: t.type.headline.fontFamily }}
          >
            {value}
          </AppText>
        </View>
      ))}
    </View>
  );
};

export default SessionDetails;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1 },
});
