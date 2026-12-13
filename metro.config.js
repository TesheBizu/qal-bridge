// Learn more https://docs.expo.dev/guides/customizing-metro/
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Bundle the prebuilt dictionary.db, and the SQLite wasm binary on web.
//
// The expo-sqlite docs also add cross-origin isolation headers here. Those
// are only needed for its synchronous API (SharedArrayBuffer). The app uses
// the async API only, so it runs on hosts that cannot set headers, such as
// GitHub Pages, and the dev server deliberately behaves the same way.
config.resolver.assetExts.push('db', 'wasm');

module.exports = config;
