import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg';

import { useTheme } from '@/theme';

const UNIT = 28;
const HEIGHT = 14;

/**
 * The woven border (tibeb) of a habesha kemis: linked diamonds in gold and
 * white. It closes the header of every screen. Purely decorative.
 */
export function TibebBand() {
  const { colors } = useTheme();
  // Tabs stay mounted, and an SVG pattern in a hidden tab cannot be shared.
  const id = `tibeb-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <View aria-hidden style={{ height: HEIGHT, backgroundColor: colors.hero }}>
      <Svg width="100%" height={HEIGHT}>
        <Defs>
          <Pattern id={id} width={UNIT} height={HEIGHT} patternUnits="userSpaceOnUse">
            <Path d="M14 0 L25 7 L14 14 L3 7Z" fill={colors.accent} />
            <Path d="M14 3.6 L19.4 7 L14 10.4 L8.6 7Z" fill={colors.hero} />
            <Path d="M14 5.6 L16.2 7 L14 8.4 L11.8 7Z" fill={colors.onHero} />
            <Path d="M0 3.4 L5.6 0 L0 0Z M28 3.4 L22.4 0 L28 0Z" fill={colors.onHero} />
            <Path d="M0 10.6 L5.6 14 L0 14Z M28 10.6 L22.4 14 L28 14Z" fill={colors.onHero} />
          </Pattern>
        </Defs>
        <Rect width="100%" height={HEIGHT} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
