# Phase 3: dictionary data pipeline

One command builds the bundled `assets/db/dictionary.db` from open data:

```bash
npm run build:dictionary              # uses cached downloads when present
npm run build:dictionary -- --refresh # downloads the latest data first
```

It needs Node 22.18 or later (built-in SQLite with FTS5, and running
TypeScript directly). No Python or other tools are needed.

## Steps

```
kaikki.org Amharic JSONL ─► parse (scripts/pipeline/wiktextract.ts) ─┐
data/ corrections, practice and curated words (review.ts) ────────────┼─► merge ─► add SMOL examples ─► dictionary.db
Google SMOL en→am sentences ──────────────────────────────────────────┘   (merge.ts)   (smol.ts)        (src/dictionary/schema.ts)
```

1. **Download** (`scripts/pipeline/download.ts`). Files are cached in
   `.cache/dictionary-data/` (git-ignored). `data/sources.lock.json` records
   the URL, SHA-256, size and date of the files the committed database was
   built from. If a fresh download differs, the build says so and updates
   the lock file, so the change shows up in `git diff`.
2. **Parse Wiktionary** (`wiktextract.ts`). Each entry keeps its Ge'ez
   headword, its romanization, one English gloss per sense, part of speech,
   homograph number, and short example sentences (up to 120 characters, with
   a translation). Senses marked `no-gloss`, single characters, and entries
   without Ge'ez are skipped. 2,475 of 2,477 entries are kept.
3. **Merge** (`merge.ts`). Duplicate entries (same spelling, part of speech
   and homograph) are combined. `data/curated-words.json` only fills gaps:
   it adds words the open data lacks, such as ሰላምታ and ሄደ, and never overrides
   Wiktionary. Wrong meanings are replaced first, from `data/corrections.json`.
4. **Example sentences** (`smol.ts`). A SMOL sentence becomes an example for
   a word when it contains that exact word. Each word gets at most two, the
   shortest first, up to 160 characters. Inflected forms (ቤቶች for ቤት) don't
   match yet.
5. **Write** (`src/dictionary/schema.ts`). The same `buildDictionary` the
   tests use creates the tables, folds every key with
   `src/dictionary/normalize.ts`, and builds the FTS5 index and the `terms`
   prefix table used on web.

## Spellings and search keys

Wiktionary uses scholarly romanization (sälam, ḳal, ṣ́äḥay). Search folds it
to plain letters (salam, qal, tsahay), and the build also generates the
spellings people actually type from the Ge'ez itself
(`src/dictionary/transliterate.ts`): ሰላም → selam, ቃል → qal, ፀሐይ → tsehay.
The sixth-order vowel is sometimes said and sometimes silent, so both
spellings are stored: ሰላምታ is found by `selamta` and by `selamita`.

The app shows an everyday spelling, made from the scholarly one by
`readableSpelling`: ṣ́äḥay → tsehay, ʾabbat → abat. The original stays in
`entries.romanization`.

Search ranks whole-word matches first (the typed text is the word, one of
its spellings, or one of its meanings, stored in `entries.headwords` and
`entries.meanings`), then
entries that contain it as a whole word, then prefix-only matches. Entries
that only point to another word, such as "alternative spelling of ፀሐይ", have
`is_variant` set and sort after the main word. See [search.md](search.md).

## English words

`src/dictionary/english-words.ts` turns the meanings around into English
words, each with its Amharic translations: "to work, labor" gives the verbs
and nouns _work_ and _labor_. Explanations are skipped, unless an entry has
nothing else.

| Detail                         | Source                                    | Words  |
| ------------------------------ | ----------------------------------------- | ------ |
| Definition, example, synonyms  | WordNet 3.1 (`wordnet.ts`)                | ~3,870 |
| American pronunciation, in IPA | CMU Pronouncing Dictionary (`cmudict.ts`) | ~4,090 |

- A word gets up to three definitions. Common senses come first, and a sense
  that shares words with the other meanings of the Amharic entry moves up.
- Synonyms people use come before rare ones. Broader and narrower words are
  listed as related only if the dictionary can translate them.
- Synonyms that the dictionary cannot translate still get a page, with a
  definition and the synonyms that have a translation. They have
  `translated = 0`, and are left out of the word list and of practice.
- WordNet has no pronouns, prepositions or conjunctions, so those have no
  definition.

### Practice words

The first meaning in the open data is often not the everyday one: January
came out as ጃንዩዌሪ instead of ጥር. So practice asks only the 1,411 pairs in
`data/practice-words.json`, which were read one by one:

```json
["January", "noun", "ጥር", "easy"]
```

The build puts the reviewed translation first on the English word page, and
adds Amharic words or meanings the open data lacks, about 400 of them. To fix
a pair, edit the file and rebuild. To fix a meaning of an Amharic entry, add
its key to `data/corrections.json` (`null` removes the entry). A correction
for an unknown key stops the build.

Both licenses ask for their text to travel with the data. It is in
`data/licenses/`, is copied into the database, and is shown in Settings.

## Related words

Wiktionary lists synonyms, antonyms, derived and related words by spelling.
`src/dictionary/relations.ts` turns them into links between entries when the
database is built, in the `relations` table:

- Links to words the dictionary doesn't have are dropped.
- Every link works both ways.
- "Alternative spelling of ፀሐይ" links to the main word, and the main word
  lists its other spellings.
- A phrase is linked with the words it is built from (ምግብ ቤት with ምግብ and ቤት).
- Entries with the same spelling link to each other.

A word appears once, under the closest relation, with at most 12 per group.
1,015 entries have at least one link.

## Output

| What                   | Count   |
| ---------------------- | ------- |
| Amharic entries        | 2,881   |
| English words          | 4,298   |
| Synonym pages          | 3,796   |
| Example sentences      | 1,307   |
| `dictionary.db` size   | ~4.5 MB |
| Size budget (warns at) | 5 MB    |

Entries have a stable `key` column (`ሰው|noun`, `ሰው|noun|2`) that survives
rebuilds, for favorites and history. The numeric `id` can
change between builds.

`__tests__/dictionary-data.test.ts` checks the committed file: its version
matches `DICTIONARY_VERSION`, every entry has a meaning and a source, and
everyday words come first in search on both the FTS5 and the prefix path. It
also checks that every word featured on the home screen exists, and that
practice asks every reviewed pair.

## When you rebuild

1. Run `npm run build:dictionary` (add `-- --refresh` for new data).
2. If `dictionary.db` changed, bump `DICTIONARY_VERSION` in
   `src/dictionary/version.ts`, so installed apps copy the new file.
3. Run `npm run check`.

## Licenses and attribution

| Source                                   | License      | Used for                  |
| ---------------------------------------- | ------------ | ------------------------- |
| English Wiktionary, Amharic entries      | CC BY-SA 4.0 | Words, meanings, examples |
| Google SMOL (SmolSent en–am)             | CC BY 4.0    | Example sentences         |
| Reviewed words in `data/` (this project) | CC BY-SA 4.0 | Missing words, practice   |

The `sources` table in `dictionary.db` stores each source's name, URL and
license, and every entry and example points to its source.

Because the Wiktionary content is CC BY-SA, **`dictionary.db` as a whole is
CC BY-SA 4.0**, while the app's code stays MIT. The app has to credit
Wiktionary and SMOL and name the license where users can see it. The About
page planned for phase 9 is the natural place, and it can read the `sources`
table.

Not used: research-only corpora, and translations listed on English
Wiktionary's English entries. That second one would add English→Amharic
pairs, but it means processing the full English Wiktionary extract, several
gigabytes. It's worth looking at again once search covers both directions
(phase 4).
