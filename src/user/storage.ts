// Gives Android and iOS the browser's `localStorage`, kept in a SQLite file.
import 'expo-sqlite/localStorage/install';

/** Reads a saved value. Missing, broken or blocked storage gives null. */
export function readSaved(key: string): unknown {
  try {
    const text = localStorage.getItem(key);
    return text === null ? null : (JSON.parse(text) as unknown);
  } catch {
    return null;
  }
}

/** Saves a value. A full or blocked storage loses the save, never the app. */
export function save(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The value still works until the app closes.
  }
}
