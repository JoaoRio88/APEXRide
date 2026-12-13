/**
 * Caderneta de selos. Cada selo depende de uma métrica do motard
 * (vinda de my_stats() no servidor) e de um limiar.
 */

export type RiderStats = {
  rides: number;
  publicRides: number;
  km: number;
  longestRide: number;
  countries: number;
  questionsAsked: number;
  answersGiven: number;
  ratingsGiven: number;
  tripsDone: number;
};

export const EMPTY_STATS: RiderStats = {
  rides: 0,
  publicRides: 0,
  km: 0,
  longestRide: 0,
  countries: 0,
  questionsAsked: 0,
  answersGiven: 0,
  ratingsGiven: 0,
  tripsDone: 0,
};

export type BadgeCategory = 'estrada' | 'exploracao' | 'comunidade';

export const BADGE_CATEGORIES: { id: BadgeCategory; title: string; hint: string }[] = [
  { id: 'estrada', title: 'Estrada', hint: 'Quilómetros e voltas gravadas' },
  { id: 'exploracao', title: 'Exploração', hint: 'Países e viagens por etapas' },
  { id: 'comunidade', title: 'Comunidade', hint: 'Partilhar, perguntar, responder e avaliar' },
];

export type BadgeDef = {
  id: string;
  name: string;
  /** Como se conquista, em linguagem simples. */
  how: string;
  /** Nome do ícone MaterialCommunityIcons. */
  icon: string;
  category: BadgeCategory;
  metric: keyof RiderStats;
  goal: number;
};

export const BADGES: BadgeDef[] = [
  // Estrada
  { id: 'primeira-volta', name: 'Primeira Volta', how: 'Grava a tua primeira volta', icon: 'flag-checkered', category: 'estrada', metric: 'rides', goal: 1 },
  { id: 'rodagem', name: 'Rodagem Feita', how: 'Soma 100 km gravados', icon: 'speedometer-slow', category: 'estrada', metric: 'km', goal: 100 },
  { id: 'dia-longo', name: 'Dia Longo', how: 'Uma volta com 300 km ou mais', icon: 'weather-sunset', category: 'estrada', metric: 'longestRide', goal: 300 },
  { id: 'habitue', name: 'Habitué', how: 'Grava 10 voltas', icon: 'road-variant', category: 'estrada', metric: 'rides', goal: 10 },
  { id: 'mil-km', name: 'Mil à Vista', how: 'Soma 1.000 km gravados', icon: 'speedometer-medium', category: 'estrada', metric: 'km', goal: 1000 },
  { id: 'viciado-curvas', name: 'Viciado em Curvas', how: 'Grava 50 voltas', icon: 'chart-bell-curve', category: 'estrada', metric: 'rides', goal: 50 },
  { id: 'cinco-mil', name: 'Cinco Mil', how: 'Soma 5.000 km gravados', icon: 'speedometer', category: 'estrada', metric: 'km', goal: 5000 },
  { id: 'volta-ao-mundo', name: 'Meia Volta ao Mundo', how: 'Soma 20.000 km gravados', icon: 'earth', category: 'estrada', metric: 'km', goal: 20000 },
  // Exploração
  { id: 'alem-fronteira', name: 'Além-Fronteira', how: 'Roda em 2 países', icon: 'passport', category: 'exploracao', metric: 'countries', goal: 2 },
  { id: 'cruzador-fronteiras', name: 'Cruzador de Fronteiras', how: 'Roda em 3 países', icon: 'map-marker-path', category: 'exploracao', metric: 'countries', goal: 3 },
  { id: 'europeu', name: 'Motard Europeu', how: 'Roda em 5 países', icon: 'airplane-marker', category: 'exploracao', metric: 'countries', goal: 5 },
  { id: 'primeira-viagem', name: 'Primeira Viagem', how: 'Termina uma viagem por etapas', icon: 'bag-suitcase', category: 'exploracao', metric: 'tripsDone', goal: 1 },
  { id: 'nomada', name: 'Nómada', how: 'Termina 5 viagens por etapas', icon: 'tent', category: 'exploracao', metric: 'tripsDone', goal: 5 },
  // Comunidade
  { id: 'partilha', name: 'Primeira Partilha', how: 'Publica uma volta na comunidade', icon: 'share-variant', category: 'comunidade', metric: 'publicRides', goal: 1 },
  { id: 'guia-local', name: 'Guia Local', how: 'Publica 5 voltas na comunidade', icon: 'map-legend', category: 'comunidade', metric: 'publicRides', goal: 5 },
  { id: 'cartografo', name: 'Cartógrafo', how: 'Publica 20 voltas na comunidade', icon: 'compass-rose', category: 'comunidade', metric: 'publicRides', goal: 20 },
  { id: 'curioso', name: 'Curioso', how: 'Faz uma pergunta sobre uma volta', icon: 'help-circle-outline', category: 'comunidade', metric: 'questionsAsked', goal: 1 },
  { id: 'prestavel', name: 'Prestável', how: 'Responde a uma pergunta nas tuas voltas', icon: 'message-reply-text-outline', category: 'comunidade', metric: 'answersGiven', goal: 1 },
  { id: 'mentor', name: 'Mentor', how: 'Responde a 10 perguntas', icon: 'school-outline', category: 'comunidade', metric: 'answersGiven', goal: 10 },
  { id: 'critico', name: 'Crítico de Estrada', how: 'Avalia 5 voltas de outros motards', icon: 'star-half-full', category: 'comunidade', metric: 'ratingsGiven', goal: 5 },
];

export type BadgeState = BadgeDef & { value: number; earned: boolean; progress: number };

export function evaluateBadges(stats: RiderStats): BadgeState[] {
  return BADGES.map((b) => {
    const value = Math.max(0, stats[b.metric] ?? 0);
    return { ...b, value, earned: value >= b.goal, progress: Math.min(1, value / b.goal) };
  });
}

/** O selo por conquistar mais perto de ficar completo. */
export function nextBadge(states: BadgeState[]): BadgeState | null {
  const open = states.filter((s) => !s.earned);
  if (!open.length) return null;
  return open.reduce((best, s) => (s.progress > best.progress ? s : best), open[0]);
}
