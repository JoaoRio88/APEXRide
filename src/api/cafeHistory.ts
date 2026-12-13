import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import type { RideHistoryEntry } from '@/domain/types';

const KEY = 'apex.cafe.historico';
let current: RideHistoryEntry[] = [];
let loaded = false;
const listeners = new Set<(h: RideHistoryEntry[]) => void>();

/**
 * Destinos da Ideia de Café que o motard já escolheu ("Ver rota / Ir").
 * Começa vazio: um utilizador novo vê todas as sugestões.
 */
export function useCafeHistory(): RideHistoryEntry[] {
  const [h, setH] = useState(current);
  useEffect(() => {
    listeners.add(setH);
    if (!loaded) {
      loaded = true;
      AsyncStorage.getItem(KEY)
        .then((raw) => {
          if (!raw) return;
          current = JSON.parse(raw) as RideHistoryEntry[];
          listeners.forEach((l) => l(current));
        })
        .catch(() => undefined);
    }
    return () => {
      listeners.delete(setH);
    };
  }, []);
  return h;
}

/** Regista que o destino foi escolhido hoje (fica fora do sorteio durante 60 dias). */
export function markCafeRide(placeId: string) {
  const today = new Date().toISOString().slice(0, 10);
  current = [{ placeId, rodeOn: today }, ...current.filter((e) => e.placeId !== placeId)].slice(0, 100);
  listeners.forEach((l) => l(current));
  AsyncStorage.setItem(KEY, JSON.stringify(current)).catch(() => undefined);
}
