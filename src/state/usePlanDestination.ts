import { useCallback } from 'react';
import type { LngLat, Place } from '@/domain/types';
import { nearestPlace } from '@/services/pois';
import { useAppState } from './AppState';
import { useCurrentLocation } from './useCurrentLocation';

export const HERE_ID = 'aqui';

/** A posição atual como ponto de partida ("A minha localização"). */
export function herePlace(coord: LngLat): Place {
  const near = nearestPlace(coord, 30);
  return { id: HERE_ID, name: 'A minha localização', region: near?.name ?? '', country: near?.country ?? 'PT', coord };
}

/**
 * Juntar um destino ao plano. Se ainda não há pontos, a partida é sempre a
 * posição atual e o lugar escolhido é o destino.
 */
export function usePlanDestination() {
  const { state, dispatch } = useAppState();
  const { coord } = useCurrentLocation();
  return useCallback(
    (place: Place) => {
      if (!state.waypoints.length) dispatch({ type: 'setWaypoints', places: [herePlace(coord), place] });
      else dispatch({ type: 'addWaypoint', place });
    },
    [state.waypoints.length, dispatch, coord],
  );
}
