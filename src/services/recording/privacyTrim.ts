import type { LngLat } from '../../domain/types';
import { haversineKm } from '../../utils/geo';

/** Metros escondidos no início e no fim de cada volta guardada no servidor. */
export const PRIVACY_TRIM_M = 500;

/**
 * Corta os primeiros e os últimos `meters` do traçado, para que uma volta
 * partilhada não revele a casa (ou o trabalho) de quem a gravou.
 * Em voltas curtas (menos de 3× o corte) fica só o terço do meio.
 */
export function trimEnds(line: LngLat[], meters = PRIVACY_TRIM_M): LngLat[] {
  if (line.length < 2) return [];
  const cum = [0];
  for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + haversineKm(line[i - 1], line[i]) * 1000);
  const total = cum[cum.length - 1];
  const cut = total >= meters * 3 ? meters : total / 3;
  const from = cut;
  const to = total - cut;
  if (to <= from) return [];

  const at = (d: number): LngLat => {
    let i = 1;
    while (i < cum.length - 1 && cum[i] < d) i++;
    const seg = cum[i] - cum[i - 1];
    const t = seg > 0 ? (d - cum[i - 1]) / seg : 0;
    const [a, b] = [line[i - 1], line[i]];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };

  const out: LngLat[] = [at(from)];
  for (let i = 0; i < line.length; i++) if (cum[i] > from && cum[i] < to) out.push(line[i]);
  out.push(at(to));
  return out;
}
