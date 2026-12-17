import { useSyncExternalStore } from 'react';

import { readSaved, save } from './storage';

export type Store<T> = {
  get: () => T;
  set: (value: T) => void;
  subscribe: (listener: () => void) => () => void;
  initial: T;
};

/**
 * A value that is kept on the device. `parse` turns whatever was saved,
 * perhaps by an older version, into a valid value.
 */
export function createStore<T>(key: string, initial: T, parse: (saved: unknown) => T): Store<T> {
  let value: T | undefined;
  const listeners = new Set<() => void>();

  const get = () => {
    if (value === undefined) {
      const saved = readSaved(key);
      value = saved === null ? initial : parse(saved);
    }
    return value;
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  };
  return {
    get,
    set(next) {
      value = next;
      save(key, next);
      listeners.forEach((listener) => listener());
    },
    subscribe,
    initial,
  };
}

/**
 * The current value; the component renders again when it changes.
 * This must stay a function named `use...`: the React Compiler would cache a
 * method call such as `store.use()` and break the order of hooks.
 */
export function useStored<T>({ subscribe, get, initial }: Store<T>): T {
  // The static web page is made without saved data, so it starts from `initial`.
  return useSyncExternalStore(subscribe, get, () => initial);
}
