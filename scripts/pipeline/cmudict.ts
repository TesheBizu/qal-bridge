/** Reads the CMU Pronouncing Dictionary and writes its American English sounds in IPA. */

const VOWELS: Record<string, string> = {
  AA: 'ɑ',
  AE: 'æ',
  AH: 'ʌ',
  AO: 'ɔ',
  AW: 'aʊ',
  AY: 'aɪ',
  EH: 'ɛ',
  ER: 'ɝ',
  EY: 'eɪ',
  IH: 'ɪ',
  IY: 'i',
  OW: 'oʊ',
  OY: 'ɔɪ',
  UH: 'ʊ',
  UW: 'u',
};

const CONSONANTS: Record<string, string> = {
  B: 'b',
  CH: 'tʃ',
  D: 'd',
  DH: 'ð',
  F: 'f',
  G: 'ɡ',
  HH: 'h',
  JH: 'dʒ',
  K: 'k',
  L: 'l',
  M: 'm',
  N: 'n',
  NG: 'ŋ',
  P: 'p',
  R: 'r',
  S: 's',
  SH: 'ʃ',
  T: 't',
  TH: 'θ',
  V: 'v',
  W: 'w',
  Y: 'j',
  Z: 'z',
  ZH: 'ʒ',
};

/** Consonant pairs and triples that can begin an English syllable. */
const ONSETS = new Set(
  (
    'P L,P R,P Y,B L,B R,B Y,T R,T W,D R,D W,K L,K R,K W,K Y,G L,G R,G W,F L,F R,F Y,V Y,TH R,' +
    'S P,S T,S K,S M,S N,S L,S W,S F,SH R,HH Y,M Y,S P L,S P R,S T R,S K R,S K W,S P Y,S K Y'
  ).split(','),
);

/** "W AO1 T ER0" → "ˈwɔtɚ". Words of one syllable get no stress mark. */
export function toIpa(phones: readonly string[]): string {
  const isVowel = (phone: string) => /\d$/.test(phone);
  const syllables = phones.filter(isVowel).length;
  const out: string[] = [];
  let onsetStart = 0; // Where the consonants before the next vowel begin in `out`.
  let consonants: string[] = [];
  let first = true;

  for (const phone of phones) {
    if (!isVowel(phone)) {
      consonants.push(phone);
      continue;
    }
    // The longest possible onset belongs to this vowel; the rest closes the last syllable.
    let split = 0;
    if (!first) {
      split = consonants.findIndex((_, i) => {
        const onset = consonants.slice(i);
        return onset.length === 1 ? onset[0] !== 'NG' : ONSETS.has(onset.join(' '));
      });
      if (split < 0) split = consonants.length;
    }
    out.push(...consonants.slice(0, split).map((c) => CONSONANTS[c]));
    onsetStart = out.length;
    out.push(...consonants.slice(split).map((c) => CONSONANTS[c]));
    const stress = phone.at(-1);
    const sound = phone.slice(0, -1);
    if (syllables > 1 && stress !== '0') out.splice(onsetStart, 0, stress === '1' ? 'ˈ' : 'ˌ');
    out.push(
      stress === '0' && sound === 'AH'
        ? 'ə'
        : stress === '0' && sound === 'ER'
          ? 'ɚ'
          : VOWELS[sound],
    );
    consonants = [];
    first = false;
  }
  return [...out, ...consonants.map((c) => CONSONANTS[c])].join('');
}

/** Words the file lists with two sounds, where the part of speech decides. */
const BY_PART_OF_SPEECH: Record<string, string> = {
  'read|verb': 'R IY1 D',
  'lead|verb': 'L IY1 D',
  'live|verb': 'L IH1 V',
  'tear|noun': 'T IH1 R',
  'wind|noun': 'W IH1 N D',
  'wound|noun': 'W UW1 N D',
  'wound|verb': 'W UW1 N D',
  'sow|verb': 'S OW1',
};

/** Returns a function that gives the IPA of a word or short phrase. */
export function readCmudict(text: string): (phrase: string, partOfSpeech: string) => string | null {
  const words = new Map<string, string[][]>();
  for (const line of text.split('\n')) {
    const [head, ...phones] = line.split('#')[0].trim().split(/\s+/);
    if (!head || phones.length === 0) continue;
    const word = head.replace(/\(\d+\)$/, '');
    words.set(word, [...(words.get(word) ?? []), phones]);
  }

  const phonesOf = (word: string, partOfSpeech: string): string[] | null => {
    const options = words.get(word);
    if (!options) return null;
    const known = BY_PART_OF_SPEECH[`${word}|${partOfSpeech}`];
    if (known) return known.split(' ');
    // REcord is a noun and reCORD a verb, and the file lists both without saying which.
    const stressed = (phones: string[]) =>
      phones.filter((p) => /\d$/.test(p)).findIndex((p) => p.endsWith('1'));
    // "use" and "estimate" end differently as verbs: yuz, not yus.
    const verbEnding = options.find((phones) => /(Z|EY2 T)$/.test(phones.join(' ')));
    if (partOfSpeech === 'verb' && verbEnding && stressed(verbEnding) === stressed(options[0])) {
      return verbEnding;
    }
    const marked = options.filter((phones) => stressed(phones) >= 0);
    if (new Set(marked.map(stressed)).size > 1) {
      const wanted = partOfSpeech === 'verb' ? Math.max : Math.min;
      const best = wanted(...marked.map(stressed));
      return options.find((phones) => stressed(phones) === best) ?? options[0];
    }
    return options[0];
  };

  return (phrase, partOfSpeech) => {
    const tokens = phrase
      .toLowerCase()
      .split(/[\s-]+/)
      .filter(Boolean);
    const all = tokens.map((token) => phonesOf(token, partOfSpeech));
    if (all.length === 0 || all.some((phones) => phones === null)) return null;
    return all.map((phones) => toIpa(phones ?? [])).join(' ');
  };
}
