import {useSyncExternalStore} from 'react';

// A small store that keeps one JSON value in localStorage. The guide uses it to
// remember the ticks of the checklist, the operating system of the reader and
// the desktop that the pictures show. Nothing leaves the browser.
//
// The server render and the first client render use the initial value, so the
// page hydrates without a mismatch. After that the stored value shows.

type Listener = () => void;

export type Store<T> = {
  get: () => T;
  set: (value: T) => void;
  subscribe: (listener: Listener) => () => void;
  initial: T;
};

export function createStore<T>(key: string, initial: T): Store<T> {
  const listeners = new Set<Listener>();
  let cache = initial;
  let loaded = false;

  const load = () => {
    try {
      const raw = window.localStorage.getItem(key);
      cache = raw === null ? initial : (JSON.parse(raw) as T);
    } catch {
      // Private mode or a blocked store: the value lives in memory only.
      cache = initial;
    }
  };

  const notify = () => listeners.forEach((l) => l());

  return {
    initial,
    get() {
      if (typeof window === 'undefined') return initial;
      if (!loaded) {
        loaded = true;
        load();
        window.addEventListener('storage', (e) => {
          if (e.key === key) {
            load();
            notify();
          }
        });
      }
      return cache;
    },
    set(value) {
      cache = value;
      loaded = true;
      try {
        window.localStorage.setItem(key, JSON.stringify(value));
      } catch {
        // Not saved. The value still works until the page closes.
      }
      notify();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, () => store.initial);
}
