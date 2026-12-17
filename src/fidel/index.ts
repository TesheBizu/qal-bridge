/** Letters and typing rules of the on-screen Amharic keyboard. */

/** The first form of every letter, in fidel order. */
export const FIDEL_ROWS: readonly (readonly string[])[] = [
  [...'ሀለሐመሠረሰሸቀ'],
  [...'በቨተቸኀነኘአከ'],
  [...'ኸወዐዘዠየደጀገ'],
  [...'ጠጨጰጸፀፈፐ'],
];

/** Letters whose "wa" form (ቋ) has its own block in Unicode. */
const WA_FORMS: Record<string, string> = { ቀ: 'ቋ', ኀ: 'ኋ', ከ: 'ኳ', ኸ: 'ዃ', ገ: 'ጓ' };
/** Letters without a "wa" form in use. */
const NO_WA = new Set('ሀዐወየ');

function baseOf(letter: string): string | null {
  const wa = Object.entries(WA_FORMS).find(([, form]) => form === letter);
  if (wa) return wa[0];
  const base = String.fromCodePoint((letter.codePointAt(0) ?? 0) & ~7);
  return FIDEL_ROWS.some((row) => row.includes(base)) ? base : null;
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
