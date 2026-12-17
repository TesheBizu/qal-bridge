import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme';

import {
  BRAND_BRIDGE,
  BRAND_DIAMONDS,
  BRAND_LETTERS,
  BRAND_RIVER,
  BRAND_SIZE,
} from './brand-paths';

/** The logo on the green header: ቃል ("word") standing on a bridge. */
export function BrandMark({ width = 116 }: { width?: number }) {
  const { colors } = useTheme();
  return (
    // The role is on a View: on the web it would turn the drawing into a heading tag.
    <View accessible accessibilityRole="header" accessibilityLabel="Qal Bridge">
      <Svg
        width={width}
        height={(width * BRAND_SIZE.height) / BRAND_SIZE.width}
        viewBox={`0 0 ${BRAND_SIZE.width} ${BRAND_SIZE.height}`}>
        <Path d={BRAND_LETTERS} fill={colors.onHero} />
        <Path d={BRAND_BRIDGE} fill={colors.accent} />
        <Path d={BRAND_DIAMONDS} fill={colors.hero} />
        <Path
          d={BRAND_RIVER}
          stroke={colors.onHeroMuted}
          strokeWidth={2.6}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
    </View>
  );
}
