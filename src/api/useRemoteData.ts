import { useEffect, useState } from 'react';
import { supabase } from './supabase';

type Entry<T> = { value: T; loaded: boolean; promise?: Promise<void>; listeners: Set<(v: T) => void> };
const cache = new Map<string, Entry<unknown>>();

/**
 * Dados remotos com valor inicial local (mock) e cache em memória partilhada.
 * Sem Supabase configurado, ou se o pedido falhar, fica o valor local: a app nunca fica vazia.
 */
export function useRemoteData<T>(key: string, fallback: T, fetcher: () => Promise<T | null>): T {
  let entry = cache.get(key) as Entry<T> | undefined;
  if (!entry) {
    entry = { value: fallback, loaded: false, listeners: new Set() };
    cache.set(key, entry as Entry<unknown>);
  }
  const [value, setValue] = useState<T>(entry.value);

  useEffect(() => {
    const e = entry!;
    e.listeners.add(setValue);
    if (supabase && !e.loaded && !e.promise) {
      e.promise = fetcher()
        .then((v) => {
          if (v != null) {
            e.value = v;
            e.listeners.forEach((l) => l(v));
          }
          e.loaded = true;
        })
        .catch((err) => console.warn(`[dados] ${key}: a usar dados locais`, err))
        .finally(() => {
          e.promise = undefined;
        });
    }
    return () => {
      e.listeners.delete(setValue);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return value;
}
