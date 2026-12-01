import { StyleSheet } from 'react-native';

import { Heart } from 'lucide-react-native';

import { AppPressable } from '@/shared/components';

import { useTheme, withAlpha } from '@/shared/theme';

import { FAVOURITES_COPY } from '../constants/stations.constants';

type FavouriteHeartProps = {
  name: string;
  onPress: () => void;
};

const SOFT = 0.12;
// The Stations card's logo slot, which this takes on Favourite Spots.
const SIZE = 40;

// The filled heart in a Favourite Spots card's corner; pressing it removes the station.
const FavouriteHeart = ({ name, onPress }: FavouriteHeartProps) => {
  const t = useTheme();

  return (
    <AppPressable
      onPress={onPress}
      haptic="light"
      hitSlop={t.space[2]}
      accessibilityRole="button"
      accessibilityLabel={FAVOURITES_COPY.remove(name)}
      accessibilityState={{ selected: true }}
      style={[
        styles.center,
        {
          width: SIZE,
          height: SIZE,
          borderRadius: t.radius.control,
          borderWidth: t.layout.hairline,
          borderColor: t.colors.border,
          backgroundColor: withAlpha(t.colors.danger, SOFT),
        },
      ]}
    >
      <Heart
        color={t.colors.danger}
        fill={t.colors.danger}
        size={t.icon.meta}
        strokeWidth={t.icon.stroke}
      />
    </AppPressable>
  );
};

export default FavouriteHeart;

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
