# Qal Bridge · ቃል

**An offline Amharic ⇄ English dictionary for Android and the web.**

[![CI](https://github.com/TesheBizu/qal-bridge/actions/workflows/ci.yml/badge.svg)](https://github.com/TesheBizu/qal-bridge/actions/workflows/ci.yml)
[![Web demo](https://img.shields.io/badge/web%20demo-open-F2B632.svg)](https://tesheBizu.github.io/qal-bridge/)
[![License: MIT](https://img.shields.io/badge/license-MIT-1B5E3F.svg)](LICENSE)

_Qal_ (ቃል) means "word" in Amharic. Qal Bridge lets you look up words in
both directions, in Ge'ez script or Latin letters, with no internet
connection.

<p>
  <img src="docs/screenshots/search-light.png" alt="Search screen with the word of the day and all words from A to Z" width="260" />
  <img src="docs/screenshots/keyboard.png" alt="Typing with the on-screen Amharic keyboard" width="260" />
  <img src="docs/screenshots/english-word.png" alt="An English word with its translations, pronunciation and definitions" width="260" />
  <img src="docs/screenshots/practice.png" alt="A practice question with four choices" width="260" />
  <img src="docs/screenshots/word-dark.png" alt="An Amharic word in dark mode" width="260" />
</p>

**Try it in your browser: <https://tesheBizu.github.io/qal-bridge/>**

**Android: [download the app](https://expo.dev/accounts/thegodofmischief/projects/qal-bridge/builds/51282855-d03f-4640-b61f-c6b8c78e01f2)** (open the link on your phone)

> **Status:** early development. Search, word pages, the Amharic keyboard,
> favorites, history, practice and themes work, on a dictionary of 2,881
> Amharic and 4,293 English words built from open data. See the [roadmap](#roadmap).

## Features (planned)

- Search both ways: Amharic → English and English → Amharic
- Type in Ge'ez (ሰላም) or Latin transliteration (selam), with typo-tolerant matching
- Works fully offline from a bundled SQLite database
- Meanings, definitions, examples, synonyms and related words
- English pronunciation, written in IPA and read aloud by the phone
- A less known word every day, with an optional notification that shows only the word
- Multiple-choice practice with 1,411 reviewed words on three levels, or with your own favorites
- Favorites and history of opened words, kept on the device
- On-screen fidel keyboard, no Amharic input method needed
- An animated intro every time the app opens
- Light and dark themes, automatic or chosen in Settings

## Tech stack

| Area       | Choice                                                                                             |
| ---------- | -------------------------------------------------------------------------------------------------- |
| App        | [Expo](https://expo.dev) SDK 58, React Native, TypeScript                                          |
| Navigation | Expo Router (file-based routes in `src/app`)                                                       |
| Data       | expo-sqlite with FTS5 full-text search (from phase 2)                                              |
| Saved data | `localStorage` from expo-sqlite, with a small store in `src/user`                                  |
| Fonts      | Inter (Latin) and Noto Sans Ethiopic (Ge'ez)                                                       |
| Quality    | ESLint, Prettier, Jest, React Native Testing Library                                               |
| CI         | GitHub Actions: lint, typecheck, format, tests, web build                                          |
| Data build | Node pipeline from Wiktionary, Google SMOL, WordNet and CMUdict ([details](docs/data-pipeline.md)) |

## Getting started

You need [Node.js 22](https://nodejs.org) and npm.

```bash
git clone https://github.com/TesheBizu/qal-bridge.git
cd qal-bridge
npm install
npm start          # then press "a" for Android or "w" for web
```

To try it on a phone, install **Expo Go** and scan the QR code that
`npm start` prints.

### Scripts

| Command                    | What it does                                             |
| -------------------------- | -------------------------------------------------------- |
| `npm start`                | Start the Expo dev server                                |
| `npm run web`              | Open the app in a browser                                |
| `npm run android`          | Open the app on an Android device or emulator            |
| `npm run lint`             | Lint with ESLint                                         |
| `npm run typecheck`        | Type-check with TypeScript                               |
| `npm run format`           | Format all files with Prettier                           |
| `npm test`                 | Run the Jest tests                                       |
| `npm run check`            | Everything CI runs, in one command                       |
| `npm run build:dictionary` | Download open data and rebuild `assets/db/dictionary.db` |

## Project structure

```
src/
  app/                 Routes (Expo Router). Every file is a screen.
    _layout.tsx        Root layout: fonts, splash screen, navigation theme
    (tabs)/            Bottom tabs: Search, Favorites, History, Practice, Settings
    word.tsx           Amharic word page, opened as /word?key=ቤት|noun
    english.tsx        English word page, opened as /english?key=house|noun
    about.tsx          About page: version, sources, licenses
  components/          Shared UI (Screen, SearchField, EntryRow, TibebBand, ...)
  dictionary/          SQLite search: normalization, schema, queries, provider
  reminder/            The daily notification
  user/                Favorites, history, practice progress and settings
  theme/               Colors, typography, spacing and the useTheme hook
__tests__/             Screen and navigation tests
data/                  Reviewed and curated words, and the source lock file for the dictionary build
scripts/               build-dictionary.ts and pipeline/: build assets/db/dictionary.db
.github/workflows/     CI
```

## Design

| Token     | Light     | Dark      | Use                                   |
| --------- | --------- | --------- | ------------------------------------- |
| Hero      | `#0E4632` | `#0F3325` | The header of every screen            |
| Primary   | `#14573C` | `#7FD1A6` | Headwords, buttons, links, active tab |
| Accent    | `#F2B632` | `#F2B632` | Woven border, focused search box      |
| Highlight | `#F2B632` | `#3B2E0C` | Word of the day                       |
| Page      | `#FFFFFF` | `#0B120F` | Page background                       |
| Ink       | `#14211B` | `#EEF2EE` | Body text                             |

The look borrows from habesha cotton: white cloth, with a woven border
(_tibeb_) that closes the green header of every screen. Amharic headwords
are set in Noto Serif Ethiopic, other Amharic text in Noto Sans Ethiopic,
and Latin text in Inter. From 900 px wide, the tabs move to a sidebar.

Phones come first: the titles scroll away while the search box stays pinned,
the tabs hide behind the keyboard, and Android's Back button closes the
results before it leaves the app.

Amharic text switches font automatically and gets a taller line height. A
test keeps every text color at WCAG AA contrast in both themes.

## Roadmap

- [x] **1. Setup:** Expo + TypeScript, Expo Router, theme, tabs, CI
- [x] **2. Search spike:** SQLite full-text search offline on Android and web ([notes](docs/search-spike.md))
- [x] **3. Data pipeline:** scripts that build `dictionary.db` from open data ([notes](docs/data-pipeline.md))
- [x] **4. Core search:** both directions, Ge'ez and Latin input, typo tolerance ([notes](docs/search.md))
- [x] **5. Word details:** meanings, part of speech, examples, related words
- [x] **6. Favorites and history:** stored on the device
- [x] **7. Fidel keyboard:** on-screen Amharic keyboard
- [x] **8. Learning:** word of the day with notification, multiple-choice practice
- [x] **9. Polish:** theme switch, app icon and splash screen, accessibility check, About page
- [x] **10a. Web demo** on GitHub Pages
- [x] **10b. Android APK** built with EAS

## Dictionary data

The words come from the Amharic entries of
[English Wiktionary](https://en.wiktionary.org/wiki/Category:Amharic_language)
(via [kaikki.org](https://kaikki.org/dictionary/Amharic/), CC BY-SA 4.0), and
example sentences from [Google SMOL](https://huggingface.co/datasets/google/smol)
(CC BY 4.0). The generated `assets/db/dictionary.db` is therefore licensed
**CC BY-SA 4.0**. See [docs/data-pipeline.md](docs/data-pipeline.md).

## Web demo

Live at <https://tesheBizu.github.io/qal-bridge/>. Every push to `main` updates it
through `.github/workflows/pages.yml`. For a fork, turn it on once under
Settings > Pages by choosing "GitHub Actions" as the source, and change
`/qal-bridge` in the workflow to the name of your repository.

## Android app

[Download the APK](https://expo.dev/accounts/thegodofmischief/projects/qal-bridge/builds/51282855-d03f-4640-b61f-c6b8c78e01f2) (version 0.1.0). Open the link on an Android phone
and tap Install. Android may ask you to allow installs from your browser, and
Google Play Protect may warn about an app from outside the Play Store; this is
normal for apps shared as a file.

The build steps are in [docs/android-build.md](docs/android-build.md).

## Security

No server, accounts or network calls, so most web security holes do not apply.
See [docs/security.md](docs/security.md) for the review.

## License

The app's code is released under the [MIT License](LICENSE). The dictionary
data in `assets/db/dictionary.db` is licensed separately under CC BY-SA 4.0
(see [Dictionary data](#dictionary-data)).
