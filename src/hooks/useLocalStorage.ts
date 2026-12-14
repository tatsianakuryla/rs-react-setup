import { useCallback, useEffect, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';

/** Turns parsed JSON into a value of T, or undefined if the data does not fit. */
export type StorageParser<T> = (value: unknown) => T | undefined;

function readValue<T>(key: string, initialValue: T, parse: StorageParser<T>): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) {
      return initialValue;
    }
    const parsed: unknown = JSON.parse(raw);
    return parse(parsed) ?? initialValue;
  } catch {
    // Broken JSON or storage blocked (e.g. some private modes): start from the default.
    return initialValue;
  }
}

function isUpdater<T>(action: SetStateAction<T>): action is (previous: T) => T {
  return typeof action === 'function';
}

/**
 * State that lives in localStorage under `key`. Generic: it knows nothing about the stored type.
 * `parse` is required: data from storage is `unknown` (another app version, manual edits), so
 * the caller must check it and may normalize it. No type assertion is needed anywhere.
 * When `key` changes, the value for the new key is read during render (no flash of stale data).
 */
export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  parse: StorageParser<T>,
): [T, Dispatch<SetStateAction<T>>] {
  const [entry, setEntry] = useState(() => ({
    key,
    value: readValue(key, initialValue, parse),
  }));

  let current = entry;
  if (entry.key !== key) {
    current = { key, value: readValue(key, initialValue, parse) };
    setEntry(current);
  }

  useEffect(() => {
    try {
      window.localStorage.setItem(current.key, JSON.stringify(current.value));
    } catch {
      // Quota exceeded, storage blocked or a value JSON cannot serialize: keep working in memory.
    }
  }, [current.key, current.value]);

  const setValue = useCallback<Dispatch<SetStateAction<T>>>((action) => {
    setEntry((previous) => ({
      key: previous.key,
      value: isUpdater(action) ? action(previous.value) : action,
    }));
  }, []);

  return [current.value, setValue];
}
