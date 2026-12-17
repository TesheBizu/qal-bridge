/**
 * Builds assets/db/dictionary.db from open data.
 *
 *   npm run build:dictionary              # uses cached downloads when present
 *   npm run build:dictionary -- --refresh # downloads the latest data first
 *
 * Steps: download (cached in .cache/dictionary-data) → parse Wiktionary →
 * correct and merge with the reviewed words in data/*.json → add SMOL example sentences → write the
 * SQLite file. Needs Node 22.18 or later (built-in SQLite with FTS5, and
 * TypeScript type stripping). Bump DICTIONARY_VERSION in
 * src/dictionary/version.ts whenever the output changes.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { buildDictionary, type SourceWord } from '../src/dictionary/schema.ts';
import { DICTIONARY_VERSION } from '../src/dictionary/version.ts';
import { fetchSource, readLock, writeLock } from './pipeline/download.ts';
import { readCmudict } from './pipeline/cmudict.ts';
import { mergeWords } from './pipeline/merge.ts';
import {
  addPracticeWords,
  correctWords,
  toPracticeWord,
  type PracticeRow,
} from './pipeline/review.ts';
import { addSmolExamples, type SmolPair } from './pipeline/smol.ts';
import { CMUDICT, CURATED, DATA_SOURCES, SMOL, WIKTIONARY, WORDNET } from './pipeline/sources.ts';
import { fromWiktextract, parseJsonLines, type WiktextractEntry } from './pipeline/wiktextract.ts';
import { readWordNet } from './pipeline/wordnet.ts';

/** Warn when the bundled database grows past this, since it ships in every install. */
const SIZE_BUDGET_BYTES = 5 * 1024 * 1024;

const root = join(import.meta.dirname, '..');
const cacheDir = join(root, '.cache', 'dictionary-data');
const lockPath = join(root, 'data', 'sources.lock.json');
const target = join(root, 'assets', 'db', 'dictionary.db');
const readData = <T>(name: string) =>
  JSON.parse(readFileSync(join(root, 'data', name), 'utf8')) as T;
const refresh = process.argv.includes('--refresh');

const lock = readLock(lockPath);

const wiktionaryText = await fetchSource(WIKTIONARY.downloads[0], cacheDir, lock, refresh);
const wiktionaryEntries = parseJsonLines<WiktextractEntry>(wiktionaryText);
const wiktionaryWords = wiktionaryEntries
  .map((entry) => fromWiktextract(entry, WIKTIONARY.id))
  .filter((word): word is SourceWord => word !== null);

const curated = readData<Omit<SourceWord, 'source'>[]>('curated-words.json').map((word) => ({
  ...word,
  source: CURATED.id,
}));
const practice = readData<PracticeRow[]>('practice-words.json').map(toPracticeWord);

const smolPairs = parseJsonLines<SmolPair>(
  await fetchSource(SMOL.downloads[0], cacheDir, lock, refresh),
);

const corrected = correctWords(
  mergeWords(wiktionaryWords, []),
  readData<Record<string, string[] | null>>('corrections.json'),
);
const merged = mergeWords(addPracticeWords(corrected, practice, CURATED.id), curated);
const words = addSmolExamples(merged, smolPairs, SMOL.id);

const [noun, verb, adj, adv, senseIndex] = await Promise.all(
  WORDNET.downloads.map((download) => fetchSource(download, cacheDir, lock, refresh)),
);
const wordNet = readWordNet({ noun, verb, adj, adv }, senseIndex);
const pronounce = readCmudict(await fetchSource(CMUDICT.downloads[0], cacheDir, lock, refresh));

mkdirSync(dirname(target), { recursive: true });
if (existsSync(target)) rmSync(target);
const db = new DatabaseSync(target);
try {
  // One file, no -wal/-shm side files, so the asset copies cleanly.
  db.exec('PRAGMA journal_mode = DELETE');
  const sources = DATA_SOURCES.map((source) => {
    const notice = join(root, 'data', 'licenses', `${source.id}.txt`);
    return existsSync(notice) ? { ...source, notice: readFileSync(notice, 'utf8').trim() } : source;
  });
  buildDictionary(db, words, sources, { ...wordNet, pronounce }, practice);
  db.exec('VACUUM');
} finally {
  db.close();
}
writeLock(lockPath, lock);

const examples = words.reduce((count, word) => count + (word.examples?.length ?? 0), 0);
const bytes = statSync(target).size;
console.log(
  [
    `Wiktionary: ${wiktionaryEntries.length} entries read, ${wiktionaryWords.length} kept`,
    `Curated: ${curated.length} words, ${practice.length} reviewed for practice`,
    `Dictionary v${DICTIONARY_VERSION}: ${words.length} entries, ${examples} examples`,
    `Wrote ${target} (${(bytes / 1024).toFixed(0)} KB)`,
  ].join('\n'),
);
if (bytes > SIZE_BUDGET_BYTES) {
  console.warn(
    `Warning: dictionary.db is over the ${SIZE_BUDGET_BYTES / 1024 / 1024} MB budget. ` +
      'Check what grew before shipping it.',
  );
}
