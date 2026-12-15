# Core search

How a typed word becomes results. The database and the two search paths are
described in [search-spike.md](search-spike.md), and the data in
[data-pipeline.md](data-pipeline.md).

## Directions

`terms.kind` says what each searchable word is: `am` (Ge'ez), `la` (a Latin
spelling of the Amharic) or `en` (a meaning). The FTS5 index has one column
for each.

| Picker       | Searches         | Example                             |
| ------------ | ---------------- | ----------------------------------- |
| Both         | `am`, `la`, `en` | `bet` finds ቤት, and "better"        |
| From Amharic | `am`, `la`       | `bet` finds ቤት only as Amharic      |
| From English | `en`             | `bet` finds meanings such as better |

"Both" is the default and does not guess the language, because many short
words are valid in each.

## Typo tolerance

`searchEntries` finds words that start with what was typed. When none of them
is exactly that word, `suggestEntries` adds up to eight close words, shown as
"Did you mean" or "Similar words".

`fuzzy.ts` compares the typed word with every word in the dictionary:

- Spellings of one sound count as equal: q and k, gn and ny, ph and f,
  doubled letters.
- A wrong, missing or extra vowel costs 0.5. So does a fidel with the right
  consonant and the wrong vowel (ሳ for ሰ).
- Any other wrong, missing or extra letter costs 1. Two swapped neighbors
  cost 1 together.
- The allowed total grows with length: 0.5 for two or three Latin letters, 1
  up to five, 1.5 beyond that. For Ge'ez, 0.5 up to three fidel, then 1.

Guesses more than 0.25 worse than the best one are dropped. Words whose
consonants differ too much are skipped without computing a distance. On a
desktop PC one comparison with all 11,900 words takes 8 to 22 ms, plus about
120 ms once to load the words. It has not been measured on a phone yet.

## Known gaps

- English words are found only if they appear in a Wiktionary gloss for an
  Amharic word, so some common ones, such as "leave", have no good result.
- Inflected forms (ቤቶች for ቤት) are not reduced to their base word.
