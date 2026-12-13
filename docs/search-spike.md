# Phase 2: offline search spike

This spike checks that Qal Bridge can search a bundled SQLite dictionary
offline, on Android and on the web, in Ge'ez script, Latin transliteration
and English.

## How it works

```
data/sample-words.json ──► scripts/build-dictionary.ts ──► assets/db/dictionary.db
                                  (Node's built-in SQLite)          │ bundled asset
                                                                    ▼
             DictionaryProvider (expo-sqlite SQLiteProvider, read-only) ──► useSearch()
```

- **Read-only data.** `dictionary.db` ships inside the app. On first launch
  expo-sqlite copies it to app storage (the browser's private file system, OPFS, on web) as
  `dictionary-v<N>.db`, and the app sets `PRAGMA query_only = ON` on the
  connection. User data (favorites, history) will live in a separate,
  writable `user.db` later, so a dictionary update never touches it.
- **Updating the data.** Bump `DICTIONARY_VERSION` in
  `src/dictionary/version.ts` whenever `dictionary.db` changes. The copy has a
  new file name, so installed apps pick up the new data. (Removing old copies
  is left for the data phase.)
- **One normalization for both sides.** `src/dictionary/normalize.ts` folds
  text into search keys, and both the build script and the app use it:
  - Ge'ez homophones fold together: ሐ/ኀ → ሀ, ሠ → ሰ, ዐ → አ, ፀ → ጸ, in every
    vowel order. Typing ሠላም finds ሰላም, and መጽሀፍ finds መጽሐፍ.
  - Latin is lowercased, and scholarly letters fold to what people type:
    ä → a, ə → e, š → sh, č → ch, ž → zh, ñ → ny, and accents and glottal
    marks (ʼ, ') are dropped. Each word can list several spellings
    (`selam`, `sälam`), and all of them are searchable.
  - Ge'ez punctuation (፡ ። ፣) separates words.

## Schema

| Table         | Purpose                                                                   |
| ------------- | ------------------------------------------------------------------------- |
| `entries`     | One row per headword: display fields plus folded search keys              |
| `entries_fts` | FTS5 index (external content) over the Amharic, Latin and English keys    |
| `terms`       | One row per searchable word, for SQLite builds without FTS5 (prefix scan) |

Every word typed must match the start of some word in the entry, in any of
the three columns. Exact headword matches sort first. Queries are tokenized
and quoted before they reach FTS5, so input such as `OR` or `NEAR(` is
treated as plain text.

## Findings

### Android: FTS5 expected, not yet run on a device

expo-sqlite's config plugin has `enableFTS` on by default (set explicitly in
`app.json`), and its native SQLite then includes FTS3, FTS4 and FTS5, so the
app should pick the FTS5 path. The FTS5 queries themselves are tested
against Node's SQLite (which has FTS5), but the spike has not yet been run on
an Android phone or emulator. To check: `npm run android`, then look for
"FTS5 full-text index" in the caption under the search results.

### Web: works offline, but without FTS5 by default

expo-sqlite's default web build (wa-sqlite compiled to wasm) does **not**
include FTS5: the bundled `wa-sqlite.wasm` contains no FTS module, and in the
browser the app reports "prefix index (no FTS5)". The plugin's `enableFTS`
only applies to Android and iOS. The
app checks `sqlite_compileoption_used('ENABLE_FTS5')` at startup and, when it
is missing, searches the `terms` table with an indexed prefix range scan
instead. Results are the same for the sample data (the tests run every
search case against both paths), but ranking is simpler and it will be
slower on a full dictionary.

To get FTS5 on web, build a custom wasm from the `expo/wa-sqlite` revision
that matches the installed expo-sqlite version, with
`-DSQLITE_ENABLE_FTS5=1`, and load it with `SQLite.configureWeb({ wasmURL })`
before opening a database. That needs Emscripten, so it is left as a
decision for later.

### Web: no special headers needed, so GitHub Pages works

The expo-sqlite docs ask for cross-origin isolation headers
(`Cross-Origin-Opener-Policy` and `Cross-Origin-Embedder-Policy`) on web.
The installed version only needs them for its **synchronous** API, which
uses `SharedArrayBuffer`. Qal Bridge only uses the async API, so it does not
need them. That matters because GitHub Pages cannot set custom headers.

Checked on the static export (`npx expo export --platform web`) served
without those headers: `crossOriginIsolated` was `false` and
`SharedArrayBuffer` was undefined, and Ge'ez, transliteration, homophone and
English searches all returned results. `metro.config.js` leaves the headers
off so the dev server behaves like GitHub Pages. Keep app code on the async
API (`getAllAsync`, not `getAllSync`) to keep it that way.

On web the database lives in the browser's private file system (OPFS), so
searching makes no network requests after the first load. Opening the site
with no connection at all also needs a service worker that caches the app
files, which belongs with the release phase.

## Trying it

```bash
npm run build:dictionary   # rebuild assets/db/dictionary.db from data/sample-words.json
npm run android            # or: npm run web
```

Try `ሰላ`, `ሠላም`, `selam`, `sälam`, `qa`, `water`, `bete kris`. In development
builds a caption under the results says which search path is active.

The data build needs Node 22.18 or later, for `node:sqlite` and running
TypeScript directly.
