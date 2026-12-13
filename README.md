# Qal Bridge · ቃል

**An offline Amharic ⇄ English dictionary for Android and the web.**

[![CI](https://github.com/TesheBizu/qal-bridge/actions/workflows/ci.yml/badge.svg)](https://github.com/TesheBizu/qal-bridge/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-1B5E3F.svg)](LICENSE)

_Qal_ (ቃል) means "word" in Amharic. Qal Bridge lets you look up words in
both directions, in Ge'ez script or Latin letters, with no internet
connection.

<p>
  <img src="docs/screenshots/search-light.png" alt="Search screen in light mode" width="260" />
  <img src="docs/screenshots/search-dark.png" alt="Search screen in dark mode" width="260" />
</p>

> **Status:** early development. Phases 1 (app foundation) and 2 (offline search spike)
> are done; the dictionary data pipeline comes next. See the [roadmap](#roadmap).

## Features (planned)

- Search both ways: Amharic → English and English → Amharic
- Type in Ge'ez (ሰላም) or Latin transliteration (selam), with typo-tolerant matching
- Works fully offline from a bundled SQLite database
- Meanings, part of speech, example sentences and related words
- Favorites, search history, word of the day and flashcards
- On-screen fidel keyboard for devices without Amharic input
- Light and dark themes

## Tech stack

| Area       | Choice                                                           |
| ---------- | ---------------------------------------------------------------- |
| App        | [Expo](https://expo.dev) SDK 58, React Native, TypeScript        |
| Navigation | Expo Router (file-based routes in `src/app`)                     |
| Data       | expo-sqlite with FTS5 full-text search (from phase 2)            |
| State      | Zustand (from phase 6)                                           |
| Fonts      | Inter (Latin) and Noto Sans Ethiopic (Ge'ez)                     |
| Quality    | ESLint, Prettier, Jest, React Native Testing Library             |
| CI         | GitHub Actions: lint, typecheck, format, tests, web build        |
| Data build | Python pipeline from Wiktionary and other open sources (phase 3) |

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

| Command                    | What it does                                   |
| -------------------------- | ---------------------------------------------- |
| `npm start`                | Start the Expo dev server                      |
| `npm run web`              | Open the app in a browser                      |
| `npm run android`          | Open the app on an Android device or emulator  |
| `npm run lint`             | Lint with ESLint                               |
| `npm run typecheck`        | Type-check with TypeScript                     |
| `npm run format`           | Format all files with Prettier                 |
| `npm test`                 | Run the Jest tests                             |
| `npm run check`            | Everything CI runs, in one command             |
| `npm run build:dictionary` | Rebuild `assets/db/dictionary.db` from `data/` |

## Project structure

```
src/
  app/                 Routes (Expo Router). Every file is a screen.
    _layout.tsx        Root layout: fonts, splash screen, navigation theme
    (tabs)/            Bottom tabs: Search, Favorites, History, Cards, Settings
  components/          Shared UI (Screen, ThemedText, EmptyState)
  dictionary/          SQLite search: normalization, schema, queries, provider
  theme/               Colors, typography, spacing and the useTheme hook
__tests__/             Screen and navigation tests
data/                  Source word lists for the dictionary build
scripts/               build-dictionary.ts: builds assets/db/dictionary.db
.github/workflows/     CI
```

## Design

| Token | Light     | Dark      | Use                                    |
| ----- | --------- | --------- | -------------------------------------- |
| Green | `#1B5E3F` | `#7FD1A6` | Brand, buttons, links, active tab      |
| Gold  | `#E0A526` | `#F0BE55` | Highlights: word of the day, favorites |
| Paper | `#FAF7F0` | `#0F1512` | Page background                        |
| Ink   | `#1C2420` | `#ECE8DF` | Body text                              |

Amharic text switches to Noto Sans Ethiopic automatically and gets a
taller line height. A test keeps every text color at WCAG AA contrast
in both themes.

## Roadmap

- [x] **1. Setup:** Expo + TypeScript, Expo Router, theme, tabs, CI
- [x] **2. Search spike:** SQLite full-text search offline on Android and web ([notes](docs/search-spike.md))
- [ ] **3. Data pipeline:** Python scripts that build `dictionary.db` from open data
- [ ] **4. Core search:** both directions, Ge'ez and Latin input, typo tolerance
- [ ] **5. Word details:** meanings, part of speech, examples, related words
- [ ] **6. Favorites and history:** stored on the device in `user.db`
- [ ] **7. Fidel keyboard:** on-screen Amharic keyboard
- [ ] **8. Learning:** word of the day and flashcards
- [ ] **9. Polish:** theme switch, app icon, splash screen, accessibility, About page
- [ ] **10. Release:** Android APK, web demo on GitHub Pages

## License

The app's code is released under the [MIT License](LICENSE). Dictionary
data, added in phase 3, comes from open sources such as Wiktionary and is
licensed separately under its own terms (CC BY-SA 4.0); the data sources
will be credited in the app and in this README.
