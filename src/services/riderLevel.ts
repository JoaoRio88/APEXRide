/**
 * Nível do motard: pontos = km gravados + 150 por cada selo conquistado.
 * Mais um nível a cada 500 pontos; o título muda nos patamares.
 */
export const POINTS_PER_BADGE = 150;

export const LEVEL_TIERS: { points: number; title: string }[] = [
  { points: 0, title: 'Novato' },
  { points: 250, title: 'Aprendiz' },
  { points: 750, title: 'Motard' },
  { points: 2000, title: 'Estradista' },
  { points: 4000, title: 'Explorador' },
  { points: 7000, title: 'Road Captain' },
  { points: 12000, title: 'Mestre das Curvas' },
  { points: 20000, title: 'Lenda da Estrada' },
];

export type RiderLevel = {
  level: number;
  title: string;
  points: number;
  nextTitle: string | null;
  nextTitleAtPoints: number | null;
  /** 0 a 1 entre o patamar atual e o seguinte. */
  progress: number;
};

export function riderLevel(km: number, badgesEarned = 0): RiderLevel {
  const points = Math.round(Math.max(0, km) + Math.max(0, badgesEarned) * POINTS_PER_BADGE);
  const tier = [...LEVEL_TIERS].reverse().find((t) => points >= t.points)!;
  const next = LEVEL_TIERS.find((t) => t.points > points) ?? null;
  const progress = next ? (points - tier.points) / (next.points - tier.points) : 1;
  return {
    level: 1 + Math.floor(points / 500),
    title: tier.title,
    points,
    nextTitle: next?.title ?? null,
    nextTitleAtPoints: next?.points ?? null,
    progress,
  };
}
