import type { Hazard } from '../../data/hazards';
import type { LngLat } from '../../domain/types';
import { haversineKm } from '../../utils/geo';

/** Distância a que se avisa (m). A 90 km/h dá cerca de 20 s para abrandar. */
export const ALERT_RADIUS_M = 500;

/**
 * Perigos a avisar nesta posição: ativos, dentro do raio e ainda não avisados.
 * Devolve os novos ids avisados para quem chama guardar.
 */
export function hazardsToAlert(
  at: LngLat,
  hazards: Hazard[],
  alreadyAlerted: ReadonlySet<string>,
  now = Date.now(),
  radiusM = ALERT_RADIUS_M,
): { hazard: Hazard; distanceM: number }[] {
  return hazards
    .filter((h) => !alreadyAlerted.has(h.id) && new Date(h.expiresAt).getTime() > now)
    .map((h) => ({ hazard: h, distanceM: Math.round(haversineKm(at, h.coord) * 1000) }))
    .filter((x) => x.distanceM <= radiusM)
    .sort((a, b) => a.distanceM - b.distanceM);
}

/** "há 25 min", "há 3 h" */
export function ageLabel(iso: string, now = Date.now()): string {
  const min = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (min < 1) return 'agora mesmo';
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  return h < 48 ? `há ${h} h` : `há ${Math.round(h / 24)} dias`;
}
