/**
 * Ge'ez (fidel) to Latin, the way people type Amharic in chats and on
 * signs: ሰላም → selam, ቃል → qal, ድልድይ → dildiy.
 *
 * Like `normalize.ts`, this file has no imports so Node can run it directly.
 */

const ETHIOPIC_START = 0x1200;
const ROW_LENGTH = 8;

/**
 * Consonant for each row of eight letters, from U+1200. `''` is a glottal
 * row (አ, ዐ), whose letters are vowels alone. Rows missing here are either
 * labialized rows (see LABIALIZED_ROWS) or letters Amharic does not use.
 */
const CONSONANTS: Record<number, string> = {
  0x1200: 'h', // ሀ
  0x1208: 'l', // ለ
  0x1210: 'h', // ሐ
  0x1218: 'm', // መ
  0x1220: 's', // ሠ
  0x1228: 'r', // ረ
  0x1230: 's', // ሰ
  0x1238: 'sh', // ሸ
  0x1240: 'q', // ቀ
  0x1250: 'q', // ቐ
  0x1260: 'b', // በ
  0x1268: 'v', // ቨ
  0x1270: 't', // ተ
  0x1278: 'ch', // ቸ
  0x1280: 'h', // ኀ
  0x1290: 'n', // ነ
  0x1298: 'ny', // ኘ
  0x12a0: '', // አ
  0x12a8: 'k', // ከ
  0x12b8: 'h', // ኸ
  0x12c8: 'w', // ወ
  0x12d0: '', // ዐ
  0x12d8: 'z', // ዘ
  0x12e0: 'zh', // ዠ
  0x12e8: 'y', // የ
  0x12f0: 'd', // ደ
  0x12f8: 'd', // ዸ
  0x1300: 'j', // ጀ
  0x1308: 'g', // ገ
  0x1318: 'g', // ጘ
  0x1320: 't', // ጠ
  0x1328: 'ch', // ጨ
  0x1330: 'p', // ጰ
  0x1338: 'ts', // ጸ
  0x1340: 'ts', // ፀ
  0x1348: 'f', // ፈ
  0x1350: 'p', // ፐ
};

/** Rows of labialized letters (ቈ, ኰ, ጐ, ...), which use only five slots. */
const LABIALIZED_ROWS: Record<number, string> = {
  0x1248: 'q', // ቈ
  0x1258: 'q', // ቘ
  0x1288: 'h', // ኈ
  0x12b0: 'k', // ኰ
  0x12c0: 'h', // ዀ
  0x1310: 'g', // ጐ
};
const LABIALIZED_VOWELS = ['we', '', 'wi', 'wa', 'we', 'w', '', ''];

/** ፘ, ፙ, ፚ */
const SPECIAL_LETTERS: Record<number, string> = { 0x1358: 'mya', 0x1359: 'rya', 0x135a: 'fya' };

/**
 * How the sixth-order vowel (ə) is written. It is often silent, as in ልጅ
 * (lij) or ሰላምታ (selamta), and often written "i", as in ድልድይ (dildiy).
 * Neither rule is right every time, so the dictionary stores both spellings.
 */
export type SchwaStyle = 'i' | 'silent';

function vowelFor(order: number, consonant: string, schwa: SchwaStyle, final: boolean): string {
  const glottal = consonant === '';
  switch (order) {
    case 0:
      // ሀ, አ and ዐ open with "a" in common spelling (ሀገር hager, አባት abat).
      return glottal || consonant === 'h' ? 'a' : 'e';
    case 1:
      return 'u';
    case 2:
      return 'i';
    case 3:
      return 'a';
    case 4:
      return 'e';
    case 5:
      if (final) return '';
      if (glottal) return schwa === 'i' ? 'i' : 'e'; // እናት: inat / enat
      return schwa === 'i' ? 'i' : '';
    case 6:
      return 'o';
    default:
      return glottal ? 'a' : 'wa'; // ኧ, ሏ
  }
}

function isEthiopicLetter(code: number): boolean {
  return code >= ETHIOPIC_START && code < 0x1360;
}

/** Transliterates Ge'ez text; anything else passes through unchanged. */
export function transliterate(text: string, schwa: SchwaStyle = 'i'): string {
  const chars = [...text.normalize('NFC')];
  let out = '';
  chars.forEach((char, index) => {
    const code = char.codePointAt(0) ?? 0;
    if (code >= 0x1360 && code <= 0x1368) {
      out += ' '; // Ethiopic punctuation: ፡ ። ፣ ፤ ...
      return;
    }
    if (!isEthiopicLetter(code)) {
      out += char;
      return;
    }
    const next = chars[index + 1]?.codePointAt(0) ?? 0;
    const final = !isEthiopicLetter(next);
    const row = code - ((code - ETHIOPIC_START) % ROW_LENGTH);
    const order = code - row;

    if (SPECIAL_LETTERS[code]) {
      out += SPECIAL_LETTERS[code];
    } else if (row in LABIALIZED_ROWS) {
      out += LABIALIZED_ROWS[row] + LABIALIZED_VOWELS[order];
    } else if (row in CONSONANTS) {
      const consonant = CONSONANTS[row];
      out += consonant + vowelFor(order, consonant, schwa, final);
    }
  });
  return out.replace(/\s+/g, ' ').trim();
}

/** Every common Latin spelling of a Ge'ez word, most likely first. */
export function popularSpellings(text: string): string[] {
  return [...new Set([transliterate(text, 'i'), transliterate(text, 'silent')])].filter(
    (spelling) => spelling.length > 0,
  );
}

/**
 * Rewrites a scholarly romanization the way people spell it day to day:
 * sälam → selam, ṣ́äḥay → tsehay, ʾämarəñña → amarinya. Unlike
 * `transliterate`, this knows which sixth-order vowels are silent, because
 * the source's romanization says so.
 */
export function readableSpelling(romanization: string): string {
  return (
    romanization
      .normalize('NFC')
      .toLowerCase()
      // Two look-alike letters are used for the same vowel.
      .replace(/\u01DD/g, '\u0259')
      .replace(/ḳ/g, 'q')
      .replace(/ṣ/g, 'ts')
      // Drop the remaining dots and acute accents: ṭ → t, č̣ → č, ś → s.
      .normalize('NFD')
      .replace(/[\u0323\u0301]/g, '')
      .normalize('NFC')
      // Doubled consonants are not written: ʾabbat → abat.
      .replace(/([^aeiouäə\s])\1/g, '$1')
      .replace(/tsts/g, 'ts')
      // After a glottal stop or h, or at the start, ä sounds like "a" and ə like "e".
      .replace(/(^|[\s-])ä/g, '$1a')
      .replace(/(^|[\s-])ə/g, '$1e')
      .replace(/[ʾʿʼʻ]ä/g, 'a')
      .replace(/[ʾʿʼʻ]ə/g, 'e')
      .replace(/([hḥḫ])ä/g, '$1a')
      .replace(/[ʾʿʼʻ'’]/g, '')
      .replace(/ä/g, 'e')
      .replace(/ə/g, 'i')
      .replace(/š/g, 'sh')
      .replace(/č/g, 'ch')
      .replace(/ž/g, 'zh')
      .replace(/ñ/g, 'ny')
      .replace(/ǧ/g, 'j')
      .replace(/ʷ/g, 'w')
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
  );
}
