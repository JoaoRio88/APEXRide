import { countryRings } from '../data/mock/countries';
import type { BorderCrossing, CountryCode, LngLat, Stage } from '../domain/types';
import { pointInPolygon } from '../utils/geo';

/** País de um ponto (ou null se estiver no mar / fora da área conhecida). */
export function countryAt(p: LngLat): CountryCode | null {
  for (const { country, ring } of countryRings) {
    if (pointInPolygon(p, ring)) return country;
  }
  return null;
}

/**
 * Percorre a geometria de cada etapa e regista cada mudança de país.
 * Pontos sem país (mar) são ignorados, para não gerar falsos cruzamentos.
 */
export function detectBorderCrossings(stages: Pick<Stage, 'geometry'>[]): {
  countries: CountryCode[];
  crossings: BorderCrossing[];
} {
  const countries: CountryCode[] = [];
  const crossings: BorderCrossing[] = [];
  let current: CountryCode | null = null;

  stages.forEach((stage, stageIndex) => {
    for (const point of stage.geometry) {
      const c = countryAt(point);
      if (!c) continue;
      if (current === null) {
        current = c;
        countries.push(c);
      } else if (c !== current) {
        crossings.push({ from: current, to: c, at: point, stageIndex });
        current = c;
        if (!countries.includes(c)) countries.push(c);
      }
    }
  });

  return { countries, crossings };
}
