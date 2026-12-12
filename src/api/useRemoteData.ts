import { useEffect, useState } from 'react';
import { supabase } from './supabase';

type Entry<T> = {
  value: T;
  loaded: boolean;
  promise?: Promise<void>;
  listeners: Set<(v: T) => void>;
  fetcher?: () => Promise<T | null>;
};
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
  entry.fetcher = fetcher;
  const [value, setValue] = useState<T>(entry.value);

  useEffect(() => {
    const e = entry!;
    e.listeners.add(setValue);
    if (!e.loaded) load(key, e);
    return () => {
      e.listeners.delete(setValue);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return value;
}

function load<T>(key: string, e: Entry<T>): Promise<void> {
  if (!supabase || !e.fetcher) return Promise.resolve();
  if (e.promise) return e.promise;
  e.promise = e
    .fetcher()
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
  return e.promise;
}

/** Volta a pedir os dados (ex.: depois de publicar). Quem usa a chave recebe o novo valor. */
export async function reloadRemoteData(key: string): Promise<void> {
  const e = cache.get(key);
  if (!e) return;
  if (e.promise) await e.promise;
  await load(key, e);
}
