import { Image } from 'react-native';

/** Width by height of the picture. */
const RATIO = 800 / 608;

/**
 * The logo on the green header: ቃል ("word") on an arched bridge, its letters
 * filled with small Amharic words. The app icons show the same picture.
 */
export function BrandMark({ width = 84, title = true }: { width?: number; title?: boolean }) {
  return (
    <Image
      source={require('@/assets/images/logo.png')}
      // On the home screen the logo is the title. Elsewhere it sits beside one.
      accessibilityRole={title ? 'header' : 'image'}
      accessibilityLabel="Qal Bridge logo"
      aria-hidden={!title}
      resizeMode="contain"
      style={{ width, height: width / RATIO }}
    />
  );
}
