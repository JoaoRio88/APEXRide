import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { DEFAULT_LOCATION } from '@/data/mock/places';
import type { LngLat } from '@/domain/types';

/**
 * Posição atual (pedido de permissão "enquanto usa a app").
 * Sem permissão ou sem GPS, devolve o Porto como posição de demonstração.
 */
export function useCurrentLocation() {
  const [coord, setCoord] = useState<LngLat>(DEFAULT_LOCATION.coord);
  const [source, setSource] = useState<'gps' | 'demo'>('demo');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') return;
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        if (!cancelled) {
          setCoord([pos.coords.longitude, pos.coords.latitude]);
          setSource('gps');
        }
      } catch {
        // mantém a posição de demonstração
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return { coord, source };
}
