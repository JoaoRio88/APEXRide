import type { LngLat } from '../../domain/types';
import { haversineKm } from '../../utils/geo';

/** Uma leitura de GPS com a velocidade indicada pelo telemóvel (m/s). */
export type SpeedFix = { coord: LngLat; at: number; accuracyM?: number | null; speedMs?: number | null };

const MAX_ACCURACY_M = 50;
/** Entre leituras muito próximas, o erro do GPS parece velocidade. */
const MIN_GAP_MS = 4000;
const MAX_GAP_MS = 30000;

/**
 * Velocidade em km/h, ou null se não se souber. No Android, uma leitura sem
 * velocidade chega como 0; por isso, um 0 só conta se a distância à leitura
 * anterior (descontando o erro do GPS) também disser que não houve movimento.
 */
export function speedKmh(fix: SpeedFix, previous: SpeedFix | null): number | null {
  if (fix.accuracyM != null && fix.accuracyM > MAX_ACCURACY_M) return null;
  if (fix.speedMs != null && fix.speedMs > 0) return fix.speedMs * 3.6;
  if (!previous) return null;
  const gap = fix.at - previous.at;
  if (gap < MIN_GAP_MS || gap > MAX_GAP_MS) return null;
  const error = Math.max(fix.accuracyM ?? 0, previous.accuracyM ?? 0);
  const meters = Math.max(0, haversineKm(previous.coord, fix.coord) * 1000 - error);
  return (meters / (gap / 1000)) * 3.6;
}
