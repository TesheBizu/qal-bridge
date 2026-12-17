import { Image } from 'react-native';

/** Width by height of the picture. */
const RATIO = 800 / 608;

/**
 * The logo on the green header: ቃል ("word") on an arched bridge, its letters
 * filled with small Amharic words. The app icons show the same picture.
 */
export function BrandMark({ width = 84 }: { width?: number }) {
  return (
    <Image
      source={require('@/assets/images/logo.png')}
      accessibilityRole="header"
      accessibilityLabel="Qal Bridge"
      resizeMode="contain"
      style={{ width, height: width / RATIO }}
    />
  );
}
