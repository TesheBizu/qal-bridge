# Core search

How a typed word becomes results. The database and the two search paths are
described in [search-spike.md](search-spike.md), and the data in
[data-pipeline.md](data-pipeline.md).

## English and Amharic

The picker chooses which word is on top, not what can be typed. English,
Ge'ez and Latin spellings of Amharic work in both modes:

| Typed      | English mode        | Amharic mode    |
| ---------- | ------------------- | --------------- |
| water      | **water** · ውሃ      | **ውሃ** · water  |
| ውሃ or wiha | **water** · ውሃ      | **ውሃ** · water  |
| bet        | **bet**, **house**… | **ቤት** · house… |

Amharic mode is `searchEntries`, which looks in all three kinds of terms:
`am` (Ge'ez), `la` (a Latin spelling) and `en` (a meaning).

English mode is `searchEnglish` (`src/dictionary/english.ts`). It finds
English words that contain what was typed, then the English words of matching
Amharic entries, in the order of their meanings. An exact word in either
language comes before partial ones.

Before anything is typed, the home screen lists every word in order, 40 at a
time as the list is scrolled (`use-browse.ts`).

## Amharic keyboard

Choosing Amharic opens the app's own keyboard (`fidel-keyboard.tsx`) and
keeps the phone's closed with `inputMode="none"`. A letter is typed in its
first form, and the gold row offers the other forms of the last letter.
Letters that share a sound share a key: holding ጸ types ፀ, and holding ሀ
offers ሐ, ኀ and ኸ. That keeps it at nine keys a row, wide enough for a thumb
on a 320 px phone. Holding Delete keeps deleting. The keyboard
types at the end of the text only. "ABC" switches to the phone's keyboard,
for Latin spellings or another Amharic keyboard.

## Typo tolerance

`searchEntries` finds words that start with what was typed. When none of them
is exactly that word, `suggestEntries` adds up to eight close words, shown as
"Did you mean" or "Similar words".

`fuzzy.ts` compares the typed word with every word in the dictionary:

- Spellings of one sound count as equal: q and k, gn and ny, ph and f,
  doubled letters.
- In Amharic, a wrong, missing or extra vowel costs 0.5, also in Latin letters
  (salam for selam). So does a fidel with the right consonant and the wrong
  vowel (ሳ for ሰ).
- Any other wrong, missing or extra letter costs 1. Two swapped neighbors
  cost 1 together.
- The allowed total grows with length: 0.5 for two or three Latin letters, 1
  up to five, 1.5 beyond that. For Ge'ez, 0.5 up to three fidel, then 1.

English words have stricter rules, because one other vowel is usually another
word (_sex_ and _six_):

- A missing or extra letter costs 1, a wrong one 1.25.
- Words of up to three letters get no guesses. The limit is 1 up to five
  letters, 1.25 up to seven and 2 beyond that.
- The first letter must be right, unless the first two are swapped.
- In English mode, English guesses come first. Amharic words in Latin letters
  are offered only when they differ by one vowel.

An English word without a translation is never replaced by one that looks
similar. Its synonyms lead to Amharic words that are close in meaning.

Guesses more than 0.25 worse than the best one are dropped. Words whose
consonants differ too much are skipped without computing a distance. On a
desktop PC one comparison with all 11,900 words takes 8 to 22 ms, plus about
120 ms once to load the words. It has not been measured on a phone yet.

## Known gaps

- English words are found only if they appear in a Wiktionary gloss for an
  Amharic word or in the reviewed words in `data/`, so some common ones have no
  result yet.
- Inflected forms (ቤቶች for ቤት) are not reduced to their base word.
