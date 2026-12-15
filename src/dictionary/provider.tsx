import { SQLiteProvider, useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useEffect, useState, type ReactNode } from 'react';

import { RetryBoundary } from '@/components/retry-boundary';

import { DictionaryContext, type Dictionary } from './context';
import { detectSearchMode } from './search';
import { DICTIONARY_VERSION } from './version';

const dictionaryAsset = require('../../assets/db/dictionary.db');

/** The app never writes to the bundled dictionary; user data goes in user.db (phase 6). */
async function makeReadOnly(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA query_only = ON');
}

function DictionaryReady({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [dictionary, setDictionary] = useState<Dictionary | null>(null);

  useEffect(() => {
    let active = true;
    detectSearchMode(db).then((mode) => {
      if (active) setDictionary({ db, mode });
    });
    return () => {
      active = false;
    };
  }, [db]);

  if (!dictionary) return null;
  return <DictionaryContext.Provider value={dictionary}>{children}</DictionaryContext.Provider>;
}

/**
 * Opens the bundled dictionary.db. On first launch expo-sqlite copies the
 * asset into app storage (on web, into the browser's storage), then every
 * search runs offline against that copy.
 */
export function DictionaryProvider({ children }: { children: ReactNode }) {
  return (
    <RetryBoundary>
      <SQLiteProvider
        databaseName={`dictionary-v${DICTIONARY_VERSION}.db`}
        assetSource={{ assetId: dictionaryAsset }}
        onInit={makeReadOnly}>
        <DictionaryReady>{children}</DictionaryReady>
      </SQLiteProvider>
    </RetryBoundary>
  );
}
