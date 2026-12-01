import { useSyncExternalStore } from 'react';
import { save } from './fixtures';
function subscribe(listener: () => void) {
  window.addEventListener('pb-storage', listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener('pb-storage', listener);
    window.removeEventListener('storage', listener);
  };
}
export function useStored<T>(key: string, fallback: T): [T, (next: T) => void] {
  const raw = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return sessionStorage.getItem('pb-ui-' + key);
      } catch {
        return null;
      }
    },
    () => null,
  );
  let value = fallback;
  if (raw) {
    try {
      value = JSON.parse(raw) ?? fallback;
    } catch {
      /* Use the initial state for old preview data. */
    }
  }
  return [
    value,
    (next) => {
      save(key, next);
      window.dispatchEvent(new Event('pb-storage'));
    },
  ];
}
