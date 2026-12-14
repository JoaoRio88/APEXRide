import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { DEFAULT_LOCATION } from '@/data/mock/places';
import type { LngLat } from '@/domain/types';

type Fix = { coord: LngLat; source: 'gps' | 'demo' };

/** Última posição conhecida, partilhada por todos os ecrãs. */
let current: Fix = { coord: DEFAULT_LOCATION.coord, source: 'demo' };
const listeners = new Set<(f: Fix) => void>();
let inFlight: Promise<Fix> | null = null;

function publish(f: Fix) {
  current = f;
  listeners.forEach((l) => l(f));
}

/** Tempo máximo à espera do GPS antes de usar a última posição conhecida. */
const FIX_TIMEOUT_MS = 8000;

/**
 * Pede uma posição nova ao GPS (permissão "enquanto usa a app").
 * Sem permissão ou sem GPS, fica a última posição conhecida (ou o Porto, em demonstração).
 */
export function refreshPosition(): Promise<Fix> {
  if (inFlight) return inFlight;
  inFlight = (async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return current;
      const pos = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), FIX_TIMEOUT_MS)),
      ]);
      if (pos) publish({ coord: [pos.coords.longitude, pos.coords.latitude], source: 'gps' });
      return current;
    } catch {
      return current;
    } finally {
      inFlight = null;
    }
  })();
  return inFlight;
}

/**
 * Posição atual. Atualiza ao abrir e sempre que algum ecrã pede uma posição
 * nova (ex.: ao carregar em "Ir"), para a rota começar onde o motard está agora
 * e não onde estava quando abriu a app.
 */
export function useCurrentLocation() {
  const [fix, setFix] = useState<Fix>(current);

  useEffect(() => {
    listeners.add(setFix);
    setFix(current);
    refreshPosition();
    return () => {
      listeners.delete(setFix);
    };
  }, []);

  return { coord: fix.coord, source: fix.source, refresh: refreshPosition };
}
