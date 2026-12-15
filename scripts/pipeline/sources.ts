/**
 * Open data the dictionary is built from. Every source here allows
 * redistribution with attribution; research-only corpora are not allowed.
 */
import type { Source } from '../../src/dictionary/schema.ts';

export type Download = {
  /** File name in the download cache. */
  file: string;
  url: string;
};

export type DataSource = Source & { downloads: Download[] };

export const WIKTIONARY: DataSource = {
  id: 'wiktionary',
  name: 'English Wiktionary (Amharic entries), extracted by Wiktextract / kaikki.org',
  url: 'https://en.wiktionary.org/wiki/Category:Amharic_language',
  license: 'CC BY-SA 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  downloads: [
    {
      file: 'kaikki-amharic.jsonl',
      url: 'https://kaikki.org/dictionary/Amharic/kaikki.org-dictionary-Amharic.jsonl',
    },
  ],
};

export const SMOL: DataSource = {
  id: 'smol',
  name: 'Google SMOL (SmolSent English–Amharic sentences)',
  url: 'https://huggingface.co/datasets/google/smol',
  license: 'CC BY 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  downloads: [
    {
      file: 'smolsent-en-am.jsonl',
      url: 'https://huggingface.co/datasets/google/smol/resolve/main/smolsent/en_am.jsonl',
    },
  ],
};

/** Hand-written entries in data/curated-words.json, for gaps in the open data. */
export const CURATED: DataSource = {
  id: 'qal-bridge',
  name: 'Qal Bridge contributors',
  url: 'https://github.com/TesheBizu/qal-bridge',
  license: 'CC BY-SA 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  downloads: [],
};

export const DATA_SOURCES: readonly DataSource[] = [WIKTIONARY, SMOL, CURATED];
