import { useSyncExternalStore } from 'react';
import { save } from './fixtures';
export function subscribe(listener: () => void) {
  window.addEventListener('pb-storage', listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener('pb-storage', listener);
    window.removeEventListener('storage', listener);
  };
}
export function useStored<T>(
  key: string,
  fallback: T,
  legacyKey?: string,
): [T, (next: T) => boolean] {
  const raw = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return (
          sessionStorage.getItem('pb-ui-' + key) ??
          (legacyKey && legacyKey !== key
            ? sessionStorage.getItem('pb-ui-' + legacyKey)
            : null)
        );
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
      if (!save(key, next)) return false;
      window.dispatchEvent(new Event('pb-storage'));
      return true;
    },
  ];
}
