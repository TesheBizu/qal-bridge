/**
 * Text normalization shared by the dictionary build script and the app.
 *
 * Both sides must fold text the same way, so this file has no imports and
 * uses only syntax that Node can run directly (type stripping), which lets
 * `scripts/build-dictionary.ts` import it.
 */

/**
 * Ge'ez letters that sound the same in modern Amharic. Each pair maps the
 * first letter of a variant series to the first letter of its common
 * series; the seven vowel orders and the eighth form follow in order.
 */
const GEEZ_HOMOPHONE_SERIES: readonly (readonly [number, number])[] = [
  [0x1210, 0x1200], // ሐ → ሀ
  [0x1280, 0x1200], // ኀ → ሀ
  [0x1220, 0x1230], // ሠ → ሰ
  [0x12d0, 0x12a0], // ዐ → አ
  [0x1340, 0x1338], // ፀ → ጸ
];

const SERIES_LENGTH = 8;

/** Folds Ge'ez homophone letters, so ሠላም and ሰላም give the same key. */
export function foldGeez(text: string): string {
  let out = '';
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    let mapped = code;
    for (const [from, to] of GEEZ_HOMOPHONE_SERIES) {
      if (code >= from && code < from + SERIES_LENGTH) {
        mapped = to + (code - from);
        break;
      }
    }
    out += String.fromCodePoint(mapped);
  }
  return out;
}

/** Letters used in scholarly transliteration, written the way people type them. */
const LATIN_REPLACEMENTS: readonly (readonly [RegExp, string])[] = [
  [/[ʼʻʾʿ'’`]/g, ''],
  [/ä/g, 'a'],
  [/[ə\u01DD]/g, 'e'],
  [/š/g, 'sh'],
  [/č/g, 'ch'],
  [/ž/g, 'zh'],
  [/ñ/g, 'ny'],
  [/ǧ/g, 'j'],
  [/ʷ/g, 'w'],
  // Ejectives: ቅ is written q, ጽ and ፅ ts.
  [/ḳ/g, 'q'],
  [/ṣ́|ṣ/g, 'ts'],
];

/** Lowercases Latin text and strips accents and glottal-stop marks. */
export function foldLatin(text: string): string {
  let out = text.normalize('NFC').toLowerCase();
  for (const [pattern, replacement] of LATIN_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }
  return out.normalize('NFD').replace(/\p{M}/gu, '');
}

/** Folds any text, Ge'ez or Latin, into a search key. */
export function foldText(text: string): string {
  return foldLatin(foldGeez(text.normalize('NFC')));
}

/** Splits folded text into words. Ge'ez punctuation such as ። and ፡ separates words. */
export function tokenize(text: string): string[] {
  return foldText(text)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((token) => token.length > 0);
}

/** The space-separated search key stored in the database for one or more strings. */
export function searchKey(...parts: readonly string[]): string {
  return [...new Set(parts.flatMap(tokenize))].join(' ');
}

/** True when the text contains a Ge'ez letter. */
export function hasFidel(text: string): boolean {
  return /[\u1200-\u135A]/.test(text);
}
