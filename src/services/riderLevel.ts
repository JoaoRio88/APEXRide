/** Patamares de nível por quilómetros gravados na app. */
const TIERS: { km: number; title: string }[] = [
  { km: 0, title: 'Novato' },
  { km: 500, title: 'Motard' },
  { km: 2000, title: 'Estradista' },
  { km: 5000, title: 'Road Captain' },
  { km: 15000, title: 'Lenda da Estrada' },
];

/** Nível 1 aos 0 km, mais um nível a cada 500 km; título pelo patamar. */
export function riderLevel(km: number): { level: number; title: string; nextTitleAtKm: number | null } {
  const safe = Math.max(0, km);
  const tier = [...TIERS].reverse().find((t) => safe >= t.km)!;
  const next = TIERS.find((t) => t.km > safe);
  return { level: 1 + Math.floor(safe / 500), title: tier.title, nextTitleAtKm: next?.km ?? null };
}
