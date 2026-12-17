/** Letters and typing rules of the on-screen Amharic keyboard. */

/** The letters in everyday use, in fidel order. The last row leaves room for Delete. */
export const FIDEL_ROWS: readonly (readonly string[])[] = [
  [...'ሀለመረሰሸቀበተ'],
  [...'ቸነኘአከወዘየደ'],
  [...'ጀገጠጨጸፈፐ'],
];

/** Rarer letters with the same or a close sound. They share a key with the common one. */
export const SAME_SOUND: Readonly<Record<string, readonly string[]>> = {
  ሀ: ['ሐ', 'ኀ', 'ኸ'],
  ሰ: ['ሠ'],
  በ: ['ቨ'],
  አ: ['ዐ'],
  ዘ: ['ዠ'],
  ጸ: ['ፀ'],
  ፐ: ['ጰ'],
};

const LETTERS = new Set([...FIDEL_ROWS.flat(), ...Object.values(SAME_SOUND).flat()]);

/** Letters whose "wa" form (ቋ) has its own block in Unicode. */
const WA_FORMS: Record<string, string> = { ቀ: 'ቋ', ኀ: 'ኋ', ከ: 'ኳ', ኸ: 'ዃ', ገ: 'ጓ' };
/** Letters without a "wa" form in use. */
const NO_WA = new Set('ሀዐወየ');

/** The first form of a letter: ላ → ለ. Null for anything but fidel. */
export function baseOf(letter: string): string | null {
  const wa = Object.entries(WA_FORMS).find(([, form]) => form === letter);
  if (wa) return wa[0];
  const base = String.fromCodePoint((letter.codePointAt(0) ?? 0) & ~7);
  return LETTERS.has(base) ? base : null;
}

/** All forms of a letter: ለ → ለ ሉ ሊ ላ ሌ ል ሎ ሏ. Empty for anything but fidel. */
export function vowelForms(letter: string): string[] {
  const base = baseOf(letter);
  if (!base) return [];
  const code = base.codePointAt(0) ?? 0;
  const forms = Array.from({ length: 7 }, (_, order) => String.fromCodePoint(code + order));
  if (!NO_WA.has(base)) forms.push(WA_FORMS[base] ?? String.fromCodePoint(code + 7));
  return forms;
}

export function lastLetter(text: string): string {
  return [...text].at(-1) ?? '';
}

export function withoutLast(text: string): string {
  return [...text].slice(0, -1).join('');
}

/** Replaces the last letter with another of its forms. */
export function withVowel(text: string, form: string): string {
  return withoutLast(text) + form;
}
