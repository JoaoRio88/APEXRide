import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import type { CountryCode, Place, PlannedRoute, RoadPreferences } from '@/domain/types';

/** Viagem que o motard quer fazer, guardada para preparar com tempo. */
export type TripWish = {
  id: string;
  title: string;
  places: Place[];
  prefs: RoadPreferences;
  distanceKm: number;
  durationMin: number;
  countries: CountryCode[];
  /** Itens da verificação da mota já confirmados. */
  checked: string[];
  createdAt: string;
};

const KEY = 'apex.viagens.desejos';
let current: TripWish[] = [];
let loaded = false;
const listeners = new Set<(w: TripWish[]) => void>();

function commit(next: TripWish[]) {
  current = next;
  listeners.forEach((l) => l(current));
  AsyncStorage.setItem(KEY, JSON.stringify(current)).catch(() => undefined);
}

/** As viagens desejadas, guardadas no telemóvel. */
export function useTripWishes(): TripWish[] {
  const [w, setW] = useState(current);
  useEffect(() => {
    listeners.add(setW);
    if (!loaded) {
      loaded = true;
      AsyncStorage.getItem(KEY)
        .then((raw) => {
          if (!raw) return;
          current = JSON.parse(raw) as TripWish[];
          listeners.forEach((l) => l(current));
        })
        .catch(() => undefined);
    }
    return () => {
      listeners.delete(setW);
    };
  }, []);
  return w;
}

/** Chave da viagem pelos pontos: a mesma rota não fica guardada duas vezes. */
export const wishKey = (places: Place[]) => places.map((p) => `${p.coord[0].toFixed(3)},${p.coord[1].toFixed(3)}`).join('|');

export function findWish(wishes: TripWish[], places: Place[]): TripWish | undefined {
  const k = wishKey(places);
  return wishes.find((w) => wishKey(w.places) === k);
}

export function saveTripWish(title: string, places: Place[], route: PlannedRoute): TripWish {
  const existing = findWish(current, places);
  if (existing) return existing;
  const wish: TripWish = {
    id: `w${Date.now().toString(36)}`,
    title,
    places,
    prefs: route.preferences,
    distanceKm: route.distanceKm,
    durationMin: route.durationMin,
    countries: route.countries,
    checked: [],
    createdAt: new Date().toISOString(),
  };
  commit([wish, ...current]);
  return wish;
}

export function removeTripWish(id: string) {
  commit(current.filter((w) => w.id !== id));
}

export function toggleWishCheck(id: string, item: string) {
  commit(
    current.map((w) =>
      w.id === id ? { ...w, checked: w.checked.includes(item) ? w.checked.filter((x) => x !== item) : [...w.checked, item] } : w,
    ),
  );
}
