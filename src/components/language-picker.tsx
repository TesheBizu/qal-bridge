import type { Language } from '@/dictionary';

import { SegmentedControl, type Segment } from './segmented-control';

const OPTIONS: readonly Segment<Language>[] = [
  { value: 'en', label: 'English', accessibilityLabel: 'English words first' },
  { value: 'am', label: 'አማርኛ', accessibilityLabel: 'Amharic words first' },
];

type LanguagePickerProps = { value: Language; onChange: (language: Language) => void };

/** Chooses the language shown on top. Both languages can be typed either way. */
export function LanguagePicker(props: LanguagePickerProps) {
  return <SegmentedControl label="Language" options={OPTIONS} tone="hero" {...props} />;
}
